'use strict'
// Keep the finding and the snapshot ID together. A later balance is never
// substituted for an uncertain opening count. No pixels are retained.
const ScanReview=(()=>{
 const count=s=>s.scanIssues?.length||0
 const named=new Set(['unreadable','jackpot','change'])
 const reasons={unreadable:'Unreadable count',jackpot:'High-value change',change:'Large change',unknown:'Unidentified flexible slot',cropped:'Flexible rows cropped',partial:'Partial grid'}
 const safeName=n=>typeof n==='string'&&n.length<=160&&!!slug(n)&&!['constructor','prototype','__proto__'].includes(n)&&!['constructor','prototype'].includes(slug(n))&&!/[\x00-\x1f\x7f]/.test(n)
 const quantity=n=>Number.isSafeInteger(n)&&n>=0&&n<=99999999
 function valid(s){
  if(s.scanIssues===undefined)return true
  const ids=new Set(s.frames.map(f=>f.id))
  return Array.isArray(s.scanIssues)&&s.scanIssues.length<=s.frames.length*640&&s.scanIssues.every(x=>
   x&&ids.has(x.id)&&typeof x.kind==='string'&&Object.hasOwn(reasons,x.kind)&&Object.keys(x).every(k=>['id','kind','name','row','col','before'].includes(k))&&
   (named.has(x.kind)?safeName(x.name):x.name===undefined)&&
   (x.before===undefined||quantity(x.before))&&
   (x.kind==='unknown'?[1,2].includes(x.row)&&Number.isInteger(x.col)&&x.col>=1&&x.col<=7:x.row===undefined&&x.col===undefined))
 }
 function remove(s,predicate){
  if(!s.scanIssues)return
  s.scanIssues=s.scanIssues.filter(x=>!predicate(x))
  if(!s.scanIssues.length)delete s.scanIssues
 }
 function forget(s,f){
  remove(s,x=>x.id===f.id)
  if(!s.frames.length)delete s.pauses
 }
 function record(s,f,scan={},rates=market.rates,pins=data.pins){
  const before=new Map(),list=ordered(s).filter(x=>x.tab===f.tab)
  let complete=false
  for(const p of list){
   if(p===f)break
   if(p.grid&&p.complete){complete=true;before.clear()}
   for(const [name,n] of Object.entries(p.q))before.set(slug(name),{name,n})
  }
  const found=[]
  const add=(kind,fields={})=>found.push({id:f.id,kind,...fields})
  for(const name of new Set(scan.unreadable||[]))if(safeName(name))add('unreadable',{name})
  for(const u of scan.unknown||[])add('unknown',{row:u.row,col:u.col})
  if(scan.full===false)add('cropped')
  if(f.grid&&!f.complete)add('partial')
  const threshold=typeof GuideForecast==='undefined'?JACKPOT_DIV:GuideForecast.cutoff()
  const items=new Map(Object.entries(f.q).map(([name,n])=>[slug(name),{name,n}]))
  if(f.grid&&f.complete)for(const [k,x] of before)if(!items.has(k))items.set(k,{name:x.name,n:0})
  for(const [k,{name,n}] of items){
   const prev=before.get(k)?.n??(complete?0:null)
   if(prev==null||prev===n)continue
   const unit=price(name,rates,pins).div,delta=Math.abs(n-prev)
   if(unit>=threshold||['mirror-of-kalandra','hinekoras-lock'].includes(k))add('jackpot',{name,before:prev})
   else if(delta*unit>=100||delta>Math.max(10,prev*.85))add('change',{name,before:prev})
  }
  if(found.length)(s.scanIssues??=[]).push(...found)
  return found
 }
 // Re-reading the same file can safely supply omitted slots without
 // replacing existing counts or moving the capture timestamp.
 function filled(s,f,names){
  const keys=new Set(names.map(slug))
  remove(s,x=>x.id===f.id&&x.kind==='unreadable'&&keys.has(slug(x.name)))
 }
 const frame=(s,x)=>s.frames.find(f=>f.id===x.id)
 const uncertainSac=(f,x)=>f.tab==='Fragments'&&x.kind==='unreadable'&&x.name==='Breachlord Sac'&&!Object.hasOwn(f.q,x.name)
 function detail(f,x){
  if(uncertainSac(f,x))return 'Breachlord Sac · Item or quantity unclear. No new count added. Any earlier balance is kept.'
  let msg=reasons[x.kind]
  if(x.name){
   const now=f.q[x.name]??(f.grid&&f.complete?0:null)
   msg+=' · '+x.name
   if(x.before!=null&&now!=null)msg+=' · '+x.before+' → '+now
  }else if(x.kind==='unknown')msg+=' · row '+x.row+', column '+x.col
  return msg
 }
 function history(s){
  if(!count(s))return ''
  return `<details class="small klEstimate"><summary>Estimate · ${count(s)} unresolved scan checks</summary>${s.scanIssues.slice(0,30).map(x=>{const f=frame(s,x);return f?'<div>'+esc(f.tab+' · '+stamp(f.t)+' · '+detail(f,x))+'</div>':''}).join('')}${count(s)>30?'<div>More checks in the private history backup.</div>':''}</details>`
 }
 function panel(s,finish=false){
  if(!count(s))return ''
  const x=s.scanIssues[0],f=frame(s,x)
  return `<div class="klVerify"><div class="row"><b>${count(s)} scan check${count(s)===1?'':'s'} pending</b><button data-action="verifyScans">Review counts</button></div>
    <div>${f?esc(f.tab+' · '+detail(f,x)):''}</div>
    <small>Missing items keep earlier balances when available. Check the original screenshot or rescan the tab with F8.</small>
    ${finish?'<div class="desktopChecks"><label><input id="asEstimate" type="checkbox">Finish as an estimate and flag unresolved checks in History and Discord.</label></div>':''}</div>`
 }
 function resolve(s,x,name,value){
  const f=frame(s,x)
  if(!f||!s.scanIssues?.includes(x))return false
  if(name!==undefined){
   if(!safeName(name)||!quantity(value)||x.name&&slug(x.name)!==slug(name))return false
   const key=Object.keys(f.q).find(n=>slug(n)===slug(name))
   if(!key&&Object.keys(f.q).length>=600)return false
   f.q[key||name]=value
  }
  remove(s,y=>y===x)
  return true
 }
 // A clean re-read may fill omissions, but never overwrite a saved
 // balance. Require the same file time and all previously observed counts.
 function repair(s,f,found,t){
  if(!s.frames.includes(f)||f.grid||!found||found.detail||found.full===false||
     found.unknown?.length||found.unreadable?.length||!found.q||
     (found.tab||'Currency')!==f.tab||t!==(f.capturedAt??f.t))return false
  if(!s.scanIssues?.some(x=>x.id===f.id&&['unreadable','unknown','cropped'].includes(x.kind)))return false
  if(Object.keys(found.q).length>600||!Object.entries(f.q).every(([n,v])=>found.q[n]===v))return false
  const extra=Object.entries(found.q).filter(([name])=>!Object.hasOwn(f.q,name))
  if(!extra.every(([name,n])=>safeName(name)&&quantity(n)))return false
  if(s.scanIssues.some(x=>x.id===f.id&&x.kind==='unreadable'&&!Object.hasOwn(found.q,x.name)))return false
  const incoming=new Set(extra.map(([name])=>slug(name)))
  for(const [name,n] of extra)f.q[name]=n
  remove(s,x=>x.id===f.id&&['unreadable','unknown','cropped'].includes(x.kind))
  // Apply the same high-value checks to newly recovered counts only.
  if(incoming.size){
   const recovered=record({...s,scanIssues:[]},f)
   const flagged=recovered.filter(x=>incoming.has(slug(x.name)))
   if(flagged.length)(s.scanIssues??=[]).push(...flagged)
  }
  return true
 }
 function open(){
  const s=data.s
  if(!count(s)){closeModal();toast('All scan checks reviewed.');return}
  const checks=s.scanIssues.slice(0,25)
  show('Review scan counts',`<p>${count(s)} pending. Check the original time and tab before confirming. A later scan adds a checkpoint and leaves earlier uncertainties visible.</p>
   <input hidden id="readOriginal" type="file" accept="image/png,image/jpeg,image/webp">
   <div role="status" class="small gold" id="readFeedback"></div>
   ${checks.map((x,i)=>{
    const f=frame(s,x),numeric=!!x.name||x.kind==='unknown'
    return `<article class="klCheck"><div class="small">${esc(f.tab)} · ${stamp(f.t)}</div><h3>${esc(detail(f,x))}</h3>
     ${numeric?`<div class="klFields">${!x.name?'<label>Item name<input list="names" maxlength="160" id="checkName'+i+'"></label>':''}
      <label>Full tab total at this time<input inputmode="numeric" maxlength="8" id="checkQty${i}" value="${x.name?f.q[x.name]??(f.grid&&f.complete?0:''):''}"></label>
      <button id="correct${i}">Confirm total</button></div>`:'<p>Review all visible stacks. Confirm only if the saved totals are accurate.</p>'}
     <div class="hl">${uncertainSac(f,x)?'<button id="emptySac'+i+'">Confirm empty · 0</button>':''}<button class="link" id="editCheck${i}">View snapshot</button>
     ${!f.grid&&f.via==='Import'&&['Currency',...FixedTabs.tabs].includes(f.tab)&&['unknown','cropped','unreadable'].includes(x.kind)?'<button class="link" id="reread'+i+'">Rescan original file</button>':''}
     ${!numeric||!x.name?'<button class="link" id="verified'+i+'">Verified unchanged or empty</button>':''}
     </div></article>`
   }).join('')}
   <div class="small">${count(s)>25?'Showing the first 25 checks. ':''}For missing items, enter zero only when the slot was empty. Confirming a total replaces that item’s whole count for this tab and time.</div>
   <div class="btnrow"><button id="verifyImport">Import screenshot</button><button id="verifyDone" class="primary">Back to session</button></div>`,true)
  function apply(x,name,n){
   if(s!==data.s||!resolve(s,x,name,n))return toast('Use a valid item name and total from 0 to 99,999,999.')
   lastScan='';save();open()
  }
  const input=$('readOriginal'),note=$('readFeedback')
  let original
  input.onchange=async()=>{
   const file=input.files[0],target=original
   if(!file||!target)return
   note.textContent='Checking the original image…'
   try{
    const c=await decode(file)
    if(s!==data.s||$('readOriginal')!==input||input.files[0]!==file||!$('modal').open)return
    const pic=pixels(c,[0,0,c.width,c.height])
    const found=FixedTabs.scan(pic)||CurrencyScanner.scan(pic)
    if(!repair(s,target,found,file.lastModified)){
     note.textContent='Use a clear full tab with the original file time and the same saved counts. Or confirm the totals manually.'
     note.scrollIntoView?.({block:'nearest'});return
    }
    lastScan='Rechecked '+target.tab+' at its original time.';save();open()
   }catch{note.textContent='Unable to read this image. Use a full-resolution screenshot.'}
  }
  checks.forEach((x,i)=>{
   if($('reread'+i))$('reread'+i).onclick=()=>{original=frame(s,x);input.value='';input.click()}
   if(uncertainSac(frame(s,x),x))$('emptySac'+i).onclick=()=>apply(x,x.name,0)
   $('editCheck'+i).onclick=()=>edit(x.id)
   if($('verified'+i))$('verified'+i).onclick=()=>apply(x)
   if($('correct'+i))$('correct'+i).onclick=()=>{
    const value=$('checkQty'+i).value.trim()
    if(!/^\d{1,8}$/.test(value))return toast('Enter a whole count. Use zero only for a confirmed empty slot.')
    apply(x,x.name||$('checkName'+i).value.trim(),Number(value))
   }
  })
  $('verifyDone').onclick=()=>{closeModal();page='session';render()}
  $('verifyImport').onclick=()=>{closeModal();pick()}
 }
 return {count,valid,record,forget,filled,resolve,repair,panel,open,history}
})()
