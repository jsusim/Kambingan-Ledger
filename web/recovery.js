'use strict'
const Restore=(()=>{
const LIMIT=16*1024*1024, COUNT=99999999;
const textSize=s=>new TextEncoder().encode(s).length;
const object=x=>x!==null && typeof x==='object' && !Array.isArray(x);
const num=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const int=(x,max)=>Number.isSafeInteger(x)&&num(x,0,max);
const safeKey=k=>typeof k==='string'&&!['prototype','__proto__','constructor'].includes(k);
const validLabel=(v,n)=>typeof v==='string'&&v.length<=n&&v.trim().length>0&&!/[\x00-\x1f\x7f]/.test(v);
const validText=(v,n)=>safeKey(v)&&validLabel(v,n);
const isTab=x=>validText(x,100);
const requireValue=(condition,message='Invalid ledger data.',status=400)=>{
  if (!condition) throw Object.assign(new Error(message),{status});
};
const itemName=(name,slug)=>validText(name,160)&&!!slug(name)&&safeKey(slug(name));
function validateBackupDoc(doc,api){
  requireValue(object(doc)&&int(doc.revision,Number.MAX_SAFE_INTEGER-1),'A valid revision is required.');
  requireValue(Array.isArray(doc.history)&&doc.history.length<=5000&&object(doc.pins),'Invalid history or price overrides.');
  const pins=Object.entries(doc.pins);
  requireValue(pins.length<=4000&&pins.every(([k,v])=>itemName(k,api.slug)&&api.slug(k)===k&&num(v,0,1e10)),'Invalid price override.');
  const ids=new Set();
  for(const s of [doc.s,...doc.history]){
    requireValue(object(s)&&validText(s.id,160)&&!ids.has(s.id)&&typeof s.title==='string'&&s.title.length<=200,'Invalid or duplicate session.');
    ids.add(s.id);
    if(s.playerName!==undefined)requireValue(validLabel(s.playerName,40),'Invalid player name.');
    if(s.strategyName!==undefined)requireValue(validLabel(s.strategyName,72),'Invalid farming strategy.');
    if(s.strategy!==undefined)requireValue(typeof s.strategy==='string'&&/^[a-z-]{1,32}$/.test(s.strategy),'Invalid strategy label.');
    if(s.priceCheckedAt!==undefined)requireValue(int(s.priceCheckedAt,8640000000000000),'Invalid price check time.');
    if(s.priceFallback!==undefined)requireValue(typeof s.priceFallback==='boolean','Invalid saved price flag.');
    if(s.frozen!==undefined)requireValue(object(s.frozen)&&Object.entries(s.frozen).every(([k,v])=>itemName(k,api.slug)&&object(v)&&(v.div===null||num(v.div,0,1e10))&&typeof v.source==='string'&&v.source.length<=180),'Invalid archived prices.');
    requireValue(num(s.adjust,-1e12,1e12)&&num(s.costs,0,1e12)&&int(s.maps,1e8),'Invalid costs, map count or adjustment.');
    requireValue(Array.isArray(s.frames)&&s.frames.length<=50000,'Session snapshot limit reached.');
    const shots=new Set(),tabs=new Set();
    for(const f of s.frames){
      requireValue(object(f)&&validText(f.id,200)&&!shots.has(f.id)&&int(f.t,8640000000000000)&&isTab(f.tab)&&object(f.q),'Invalid or duplicate snapshot.');
      requireValue((f.via===undefined||['Folder','Import','Chat','Manual','Companion'].includes(f.via))&&(f.approx===undefined||typeof f.approx==='boolean'),'Invalid snapshot source.');
      requireValue(f.capturedAt===undefined||int(f.capturedAt,8640000000000000),'Invalid original capture time.');
      if(f.recovered!==undefined)requireValue(typeof f.recovered==='boolean','Invalid recovery flag.');
      if(f.grid!==undefined||f.complete!==undefined)requireValue([12,24].includes(f.grid)&&typeof f.complete==='boolean','Invalid stash grid.');
      shots.add(f.id);tabs.add(f.tab);
      requireValue(tabs.size<=100,'Too many tabs in a session.');
      const rows=Object.entries(f.q), seen=new Set();
      requireValue(rows.length>0&&rows.length<=600,'Each snapshot needs 1 to 600 stack totals.');
      for(const [k,v] of rows){
        requireValue(itemName(k,api.slug)&&!seen.has(api.slug(k))&&int(v,COUNT),'Invalid stack name, duplicate item or quantity.');
        seen.add(api.slug(k));
      }
    }
  }
}
 function check(raw){
  if(!raw||raw.format!=='kambingan-ledger-v1')throw Error('Choose the JSON from History → Back up history.')
  const {s,history,pins,revision}=raw
  const next={s,history,pins,revision}
  validateBackupDoc(next,{slug})
  for(const run of [s,...history]){
   if(typeof SessionPause!=='undefined'&&!SessionPause.valid(run,run!==s))throw Error('Invalid session break times.')
   if(typeof ScanReview!=='undefined'&&!ScanReview.valid(run))throw Error('Invalid scan review details.')
   for(const id of [run.id,...run.frames.map(f=>f.id)])if(/[<>"'&]/.test(id))throw Error('Unsupported record ID.')
   for(const [k,v] of Object.entries(run.frozen||{})){
    if(k!==slug(k))throw Error('Unrecognized saved quote.')
    run.frozen[k]={div:v.div,source:v.source,...(v.thin?{thin:true}:{})}
   }
  }
  return next
 }
 function stats(d){
  const n=[d.s,...d.history].reduce((v,s)=>v+s.frames.length,0)
  return `${d.history.length} archived runs · ${d.s.frames.length} current scans · ${n} total scans · ${Object.keys(d.pins).length} price overrides`
 }
 let restoring=false
 async function requireIdle(){
  if(await Companion.queued()||running||jobs.length||pending.length||AutoPost.busy())throw Error('Finish the pending captures and reports first.')
 }
 // Serialize with routine saves. A refused write must leave the original
 // history on screen. Never queue a restored run for Discord delivery.
 async function replace(expected,body,next){
  let problem='Could not save the import. Check disk space and try again.'
  busy=true
  writing=Promise.resolve().then(async()=>{
   const res=await desktopPost('/save?rev='+expected,body)
   if(res.status===409){
    conflict=true
    problem='A newer save exists. Reopen Ledger and choose the backup again.'
   }
   if(!res.ok)return false
   if((await res.json()).ok!==true)throw Error()
   storeGen++
   desktopStore.data=data=next
   rev++;demo=null;filterTab='';lastScan='';skipped=0;page='history';cloud='Saved on this PC'
   return true
  }).catch(()=>{
   // A connection failure can occur after SQLite committed the replacement.
   conflict=true
   problem='Save unconfirmed. Reopen Ledger to check which history was saved.'
   return false
  }).finally(()=>{busy=false;writing=null})
  const ok=await writing
  render()
  if(!ok)throw Error(problem)
 }
 async function install(d){
  if(restoring)throw Error('A restore is already in progress.')
  restoring=true
  try{
   const next=check({...d,format:'kambingan-ledger-v1'})
   await requireIdle()
   if(conflict||saveError||!await sync())throw Error('Resolve the save error first.')
   const expected=storeGen
   const body=JSON.stringify({...desktopStore,data:next,savedAt:Date.now()})
   if(textSize(body)>LIMIT)throw Error('These runs and desktop settings exceed the 16 MB local save limit.')
   // The host takes its copy from the committed revision. Repeat the same
   // revision check on the final write so a newer save can never be replaced.
   const result=await desktopPost('/backup?rev='+expected,'{}').catch(()=>null)
   if(result?.status===409)throw Error('A newer save exists. Reopen Ledger and choose the backup again.')
   if(!result?.ok||!(await result.json().catch(()=>null))?.ok)throw Error('Could not back up the current ledger. Check free space and folder permissions. Your history is unchanged.')
   await requireIdle()
   if(storeGen!==expected||conflict||saveError||autoDirty||dirty||writing)throw Error('The ledger changed during backup. Check the latest save and retry.')
   await replace(expected,body,next)
   closeModal();toast('History restored on this PC')
  }finally{restoring=false}
 }
 function open(){
  if(conflict||saveError)return toast('Resolve the local save first.')
  show('Restore farming history',`<p>Preview a backup, then confirm to replace your runs and price overrides. Desktop settings stay in place. Restoring sends no Discord reports.</p>
   <label>Automatic backup<select id="automaticSave" disabled><option value="">Checking local backups…</option></select></label>
   <p class="small">Ledger keeps up to 4 pre-upgrade and 8 pre-restore copies in Backups.sqlite3, separate from the 12 recent saves. Use Back up history to keep a private copy on another drive.</p>
   <label>Recent local save<select id="previousSave"><option value="">Select a save</option></select></label>
   <label>Or choose a history JSON file<input type="file" id="restoreFile" accept=".json,application/json"></label>
   <p class="small">On this PC · ${stats(data)}</p>
   <div class="notice" role="status" id="restorePreview">Choose a backup to preview its contents.</div>
   <div class="btnrow"><button id="exportFirst">Back up current history</button><button id="installHistory" class="primary" disabled>Restore history</button></div>`)
  const file=$('restoreFile'),prev=$('previousSave'),auto=$('automaticSave'),button=$('installHistory'),preview=$('restorePreview'),openedAt=storeGen
  let choice=null,seq=0
  for(let step=1;step<Math.min(12,openedAt);step++)prev.add(new Option('Save '+(openedAt-step)+' · '+step+' save'+(step===1?'':'s')+' ago',String(step)))
  prev.disabled=prev.options.length<2
  $('exportFirst').onclick=backupHistory
  readStore('/backups').then(rows=>{
   for(const [id,reason,t,revision] of rows){
    if(!int(id,999999999)||!id||![1,2].includes(reason)||!int(t,4294967295)||!int(revision,999999999))continue
    auto.add(new Option((reason===1?'Before upgrade':'Before restore')+' · '+new Date(t*1000).toLocaleString()+' · Save '+revision,String(id)))
   }
   auto.options[0].text=auto.options.length>1?'Select a backup':'No automatic backups yet'
   auto.disabled=auto.options.length<2||restoring
  }).catch(()=>{auto.options[0].text='Backups unavailable. Check disk space and restart.'})
  async function choose(f,step,id){
   const token=++seq;button.disabled=true;choice=null;preview.textContent='Checking backup…'
   try{
    if(f?.size>LIMIT)throw Error('Backup exceeds 16 MB.')
    let raw,date=''
    if(f)raw=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
    else if(step||id){
     let doc
     if(id)doc=await readStore('/backup?id='+Number(id))
     else{
      const old=await readStore('/older?step='+Number(step))
      if(old?.gen!==openedAt-Number(step))throw Error('Recent saves changed. Reopen Restore history.')
      doc=old.doc
     }
     if(!doc?.data)throw Error('No ledger in this save.')
     raw={...doc.data,format:'kambingan-ledger-v1'}
     if(doc.savedAt)date=' · '+stamp(doc.savedAt)
    }else throw Error('Select a history backup.')
    if(seq!==token)return
    choice=check(raw)
    preview.textContent='Backup · '+stats(choice)+date+'. Ledger saves a copy of your current history before restoring.'
    button.disabled=false
   }catch(e){if(seq===token)preview.textContent=e.message||'This file could not be read.'}
  }
  file.onchange=()=>{auto.value=prev.value='';return choose(file.files[0])}
  prev.onchange=()=>{auto.value=file.value='';return choose(null,prev.value)}
  auto.onchange=()=>{prev.value=file.value='';return choose(null,null,auto.value)}
  button.onclick=async()=>{
   if(!choice||restoring||button.disabled)return
   if(!confirm('Replace the current ledger on this PC with '+stats(choice)+'?'))return
   const modal=$('modal'),close=$('close'),prevent=e=>e.preventDefault()
   modal.addEventListener('cancel',prevent)
   close.disabled=file.disabled=prev.disabled=auto.disabled=button.disabled=true
   preview.textContent='Backing up the current history and restoring your selection…'
   try{await install(choice)}catch(e){preview.textContent=e.message;button.disabled=!!conflict}
   finally{
    modal.removeEventListener('cancel',prevent)
    close.disabled=file.disabled=false
    auto.disabled=auto.options.length<2;prev.disabled=prev.options.length<2
   }
  }
 }
 return {open,check,install}
})()
