'use strict'
const Restore=(()=>{
const LIMIT=1500000, COUNT=99999999;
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
  return `${d.history.length} archived runs · ${d.s.frames.length} current scans · ${n} total scans`
 }
 async function install(d){
  if(await Companion.queued()||running||jobs.length||pending.length||AutoPost.busy())throw Error('Finish the pending captures and reports first.')
  if(!await sync())throw Error('Resolve the save error first.')
  const {s,history,pins,revision}=d
  data={s,history,pins,revision};demo=null;filterTab='';lastScan='';skipped=0
  page='history';save()
  if(!await sync())throw Error('The imported history is open in memory. Check disk space before exiting.')
  closeModal();toast('History restored on this PC')
 }
 function open(){
  if(conflict||saveError)return toast('Resolve the local save first.')
  show('Restore farming history',`<p>Choose your private Kambingan history JSON. The import includes the current run, archived sessions, prices at finish and manual overrides. No Discord reports are sent.</p>
   <label>History backup<input type="file" id="restoreFile" accept=".json,application/json"></label>
   <div class="sep"><label>Or choose a recent local save<select id="previousSave"><option value="">Select a version</option></select></label>
   <p class="small">Windows keeps the last 12 saves in this database. For a separate backup, use Back up history and store the file somewhere safe.</p></div>
   <div class="notice" role="status" id="restorePreview"></div>
   <div class="btnrow"><button id="exportFirst">Back up current history</button><button id="installHistory" class="primary" disabled>Restore history</button></div>`)
  let file=$('restoreFile'),prev=$('previousSave'),button=$('installHistory'),preview=$('restorePreview'),choice=null,seq=0
  preview.textContent='On this PC · '+stats(data)
  for(let step=1;step<Math.min(12,storeGen);step++)prev.add(new Option('Save '+(storeGen-step)+' · '+step+' save'+(step===1?'':'s')+' ago',String(step)))
  prev.disabled=prev.options.length<2
  $('exportFirst').onclick=backupHistory
  async function choose(f,step){
   const token=++seq;button.disabled=true;choice=null;preview.textContent='Checking backup…'
   try{
    if(f?.size>12582912)throw Error('Backup exceeds 12 MB.')
    let raw,date=''
    if(f)raw=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
    else if(step){
     const old=await readStore('/older?step='+Number(step))
     if(!old?.doc?.data)throw Error('No ledger in this save.')
     raw={...old.doc.data,format:'kambingan-ledger-v1'}
     date=' · '+stamp(old.doc.savedAt)
    }else throw Error('Select a history backup.')
    if(seq!==token)return
    choice=check(raw)
    preview.textContent='Import · '+stats(choice)+date+'. This replaces the local runs and price overrides. It keeps desktop settings.'
    button.disabled=false
   }catch(e){if(seq===token)preview.textContent=e.message||'This file could not be read.'}
  }
  file.onchange=()=>{prev.value='';choose(file.files[0])}
  prev.onchange=()=>{file.value='';choose(null,prev.value)}
  button.onclick=async()=>{
   if(!choice)return
   if((data.s.frames.length||data.s.maps||data.s.costs||data.s.adjust||data.history.length||Object.keys(data.pins).length)&&
     !confirm('Replace the current ledger on this PC? Make a backup first if you want to keep it.'))return
   button.disabled=true
   try{await install(choice)}catch(e){preview.textContent=e.message;button.disabled=false}
  }
 }
 return {open,check,install}
})()
