'use strict'
const Companion=(()=>{
 let status=null,checking=false,held=null,note='',error=''
 const badge=()=>!status?'Checking F8':status.queued?status.queued+' queued':status.bound?'F8 ready':'F8 paused'
 const link=()=>'<button class="link" data-action="companion">Capture settings</button>'
 function tip(){
  const text=error||status?.error||note
  return text?`<div class="notice">${esc(text)} <button class="link" data-action="companion">F8 help</button></div>`:''
 }
 function duplicate(s,tab,q,t){
  if([s,...data.history].some(run=>run.frames.some(x=>x.t===t&&x.tab===tab&&x.via==='Companion')))return true
  const prev=ordered(s).filter(x=>x.tab===tab).at(-1)
  return !!prev&&Math.abs(t-prev.t)<15000&&Object.keys(prev.q).length===Object.keys(q).length&&Object.keys(q).every(k=>q[k]===prev.q[k])
 }
 function open(){
  show('F8 stash capture',`<div class="row"><b>${esc(badge())}</b> <span class="tag">Windows · x64</span></div>
   <p>Bring Path of Exile 2 to the front in windowed or borderless mode. Open the stash, move the pointer off items and press <kbd>F8</kbd> once per tab. Repeat after farming.</p>
   <p>Keep the selected label and full grid visible. Confirm a unique name for each normal and quad tab. F8 can also use a custom marker saved in Stash tabs. Check resized layouts before saving.</p>
   <p>Leave this window open or minimized. Close dialogs for scans to process. Check Timeline if a scan needs review. Repeated identical captures within 15 seconds are skipped.</p>
   <p>Capture includes the visible game area, including any overlapping windows. The app keeps up to eight captures in memory. Only quantities, item names and session details go into your ledger.</p>
   <p>Use the crystal in the Windows notification area to pause F8, reopen Ledger or exit. If F8 is unavailable, quit the previous companion and choose the tray option to enable F8.</p>
   <div class="btnrow"><button id="captureDone" class="primary">Done</button></div>`)
  $('captureDone').onclick=closeModal
 }
 async function queued(){
  if(held||pending.length||running)return true
  try{return (await readStore('/hotkey')).queued>0}catch{return true}
 }
 async function processShot(s){
  const response=await desktopRequest('/capture?id='+s.id)
  if(!response.ok)throw Error()
  const canvas=await decode(await response.blob())
  const job={t:s.timestamp,via:'Companion'}
  if(demo||$('modal').open||pending.length||jobs.length)return
  const found=identifyStash(canvas)
  let outcome
  if(found?.grid)outcome=GridImport.accept(found.grid,job)
  else if(found?.custom)outcome=acceptCustom(found,job)
  else if(found&&!found.detail){
   const tab=found.tab||'Currency'
   outcome=duplicate(data.s,tab,found.q,job.t)?'duplicate':acceptCurrency(found,job)
  }
  held=s.id
  if(outcome==='duplicate'){note='Duplicate scan skipped. Wait 15 seconds to add an unchanged checkpoint.'}
  else if(!outcome){skipped++;note='F8 could not match this stash. Show the full grid without tooltips and try again.'}
  else note=outcome==='review'&&!ScanReview.count(data.s)?'Review the highlighted scan in Ledger.':''
  render()
 }
 async function poll(){
  if(checking||conflict||demo||running||jobs.length||pending.length||$('modal').open||Batch.opened)return
  checking=true
  try{
   const next=await readStore('/hotkey'),changed=JSON.stringify(status)!==JSON.stringify(next)||error
   status=next;error=''
   if(changed)render()
   if(held&&held!==next.id)held=null
   if(!next.queued||demo||$('modal').open||jobs.length||pending.length||running)return
   if(!held){
    running=true
    try{await processShot(next)}finally{running=false;if(jobs.length)pump()}
   }
   if(held&&!pending.length&&await sync()){
    const done=await desktopPost('/ack',String(held))
    if(done.ok||done.status===409){held=null;if(note==='Review the highlighted scan in Ledger.'&&next.queued&&!lastScan)note=''}
    else throw Error()
   }
  }catch{
   if(!error){error='Capture is unavailable. Reopen Ledger from its tray icon. Unprocessed captures stay queued while the app is running.';render()}
  }finally{checking=false}
 }
 return {poll,tip,duplicate,queued,open,link,badge}
})()
