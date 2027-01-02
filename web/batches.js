'use strict'
const Batch=(()=>{
 let state=null
 const key=tab=>tab.trim().toLowerCase()
 const images=files=>[...files].filter(f=>/^image\/(png|webp|jpeg)$/.test(f.type)||/\.(png|jpe?g|webp)$/i.test(f.name))
 const valid=q=>q&&Object.keys(q).length&&Object.values(q).every(n=>Number.isInteger(n)&&n>=0&&n<=99999999)
 function check(entries,t,frames,queued=[]){
  if(!entries.length)return 'Add screenshots to begin.'
  if(entries.some(e=>!e.done))return 'Reading the screenshots on this device…'
  if(!Number.isFinite(t)||t<0)return 'Enter a checkpoint time.'
  if(entries.some(e=>e.scaled&&!e.confirmed))return 'Confirm each resized custom layout after checking its counts.'
  if(entries.some(e=>e.grid&&(!e.checked||GridImport.validTab(e.tab,e.grid.n))))return 'Review the highlighted grids and confirm each tab name.'
  if(entries.some(e=>!e.tab||!valid(e.q)))return 'Remove unreadable images or correct the highlighted counts.'
  if(new Set(entries.map(e=>key(e.tab))).size!==entries.length)return 'Keep one shot per tab. For different points in time, choose Import separately.'
  if(frames.length+entries.length>5000)return 'This run would exceed 5,000 screenshots. Start another session.'
  const hit=entries.find(e=>[...frames,...queued].some(f=>key(f.tab)===key(e.tab)&&f.t===t))
  if(hit)return hit.tab+' already has a snapshot at this time. Check the time or remove the duplicate.'
  return ''
 }
 async function read(file){
  const c=await decode(file)
  const found=identifyStash(c)
  let q,tab,notes=[],checks=found?.custom?{}:found||{}
  if(found?.grid){
   const {grid}=found,stats=GridImport.compute(grid)
   const ok=grid.matched&&!stats.error&&!GridImport.assessGrid(grid,file.lastModified||Date.now(),grid.tab,stats)
   return gridEntry(grid,!!ok)
  }
  if(found&&!found.custom){
   tab=found.tab||'Currency';q=found.q
   if(found.detail)notes.push('Flexible slots only. Use a full Currency screenshot for this tab’s balance.')
   if(found.unreadable?.length)notes.push('Unreadable · '+found.unreadable.join(', '))
   if(found.full===false)notes.push('Cropped flexible rows')
   if(found.unknown?.length)notes.push(found.unknown.length+' unidentified slots')
  }else{
   const custom=found?.custom
   if(!custom)return {error:'Tab not recognized. Show the full grid without a tooltip.'}
   tab=custom.name
   if(custom.scaled)notes.push('Image size changed. Check this layout and its counts.')
   const rows=custom.slots.map(x=>scanSlot(c,x.name,x.r,x.ref))
   const safe=rows.filter(x=>x.ok&&/^[0-9]{1,8}$/.test(x.value))
   q=Object.fromEntries(safe.map(x=>[x.name,Number(x.value)]))
   checks.unreadable=rows.filter(x=>!safe.includes(x)).map(x=>x.name)
   if(safe.length<rows.length)notes.push('Uncertain · '+rows.filter(x=>!safe.includes(x)).map(x=>x.name).join(', '))
  }
  if(!valid(q))return {error:'No readable counts. Try a clearer image.'}
  return {tab,q,scaled:!!found.custom?.scaled,notes,checks}
 }
 function gridEntry(grid,checked){
  const stats=GridImport.compute(grid)
  const notes=[stats.error||(!checked?'Check tab name and stacks':''),
   stats.skipped?'Partial grid · '+stats.skipped+' skipped':''].filter(Boolean)
  return {grid,tab:grid.tab,checked,q:stats.q,notes,meta:GridImport.fields(grid,stats)}
 }
 function prepare(entries,t,frames,manual){
  return entries.map(e=>({id:id(),t,tab:frames.find(f=>key(f.tab)===key(e.tab))?.tab||e.tab,
    q:{...e.q},...e.meta,via:'Import',capturedAt:e.time,approx:!manual&&(e.approx||e.time!==t)}))
 }
 function totals(e,t){
  let total=0,missing=0,check=[]
  const known=Object.assign({},...ordered(data.s).filter(f=>key(f.tab)===key(e.tab)&&f.t<=t).map(f=>f.q))
  for(const [name,n] of Object.entries(e.q)){
   const value=price(name,market.rates,data.pins).div,prev=known[name]
   if(value==null&&n)missing++
   total+=n*(value??0)
   if((['mirror-of-kalandra','hinekoras-lock'].includes(slug(name))&&n!==(prev??0))||
    (prev!=null&&Math.abs(n-prev)*(value||0)>=100))check.push(name+' '+(prev==null?'':prev+' → ')+n)
  }
  return {total,missing,check}
 }
 function update(){
  if(!state)return
  const {entries}=state,t=Date.parse($('when').value)
  const reason=check(entries,t,data.s.frames,pending)
  const times=entries.map(e=>e.time)
  const span=Math.max(...times)-Math.min(...times)
  $('batchSave').disabled=!!reason
  $('batchSeparate').disabled=!entries.length||entries.some(e=>!e.done)
  let info=reason
  if(!reason){
   const frames=prepare(entries,t,data.s.frames,state.manual)
   const r=summarize({...data.s,frames:[...data.s.frames,...frames]},market.rates,data.pins)
   info=entries.length+' tabs · '+fmt(r.wealth)+' div projected wealth · '+(r.paired?sign(r.profit)+' div session net':'Opening balances')
  }
  $('batchNote').textContent=info
  $('batchNote').className='small '+(reason&&entries.length?'gold':'pos')
  $('batchSpan').textContent=span>300000?'These files span '+elapsed(span)+'. Check that they belong to the same point in your run.':''
 }
 function draw(){
  if(!state||state.editing)return
  const entries=state.entries
  if(!state.manual&&entries.length)$('when').value=localTime(Math.max(...entries.map(e=>e.time)))
  const t=Date.parse($('when').value)
  $('batchRows').innerHTML=entries.map((e,i)=>{
   const dup=e.tab&&entries.some(a=>a!==e&&a.tab&&key(a.tab)===key(e.tab))
   const {total,missing,check}=e.tab?totals(e,t):{}
   const issues=e.tab?[...e.notes,dup?'Duplicate tab':'',missing?missing+' unpriced':'',check.length?'Check counts · '+check.join(', '):''].filter(Boolean):[]
   return `<div class="batchEntry"><div class="row"><div><b>${esc(e.tab||(e.grid?GridImport.kind(e.grid.n):e.done?'Unable to read':'Scanning…'))}</b> ${e.tab?'<span class="small" data-totals>'+Object.values(e.q).filter(Boolean).length+' stacks · '+fmt(total,4)+' div read</span>':''}
    <small>${esc(e.file.name)} · ${stamp(e.time)}</small></div><button class="link warn" data-drop-shot="${i}">Remove</button></div>
    ${issues.length||e.error?`<div class="small gold">${esc(e.error||issues.join(' · '))}</div>`:''}
    ${e.scaled?`<label class="inline"><input type="checkbox" data-confirm-sized="${i}"${e.confirmed?' checked':''}> I checked this layout and its counts</label>`:''}
    ${e.grid?`<div class="giBatch">${e.grid.banner?`<img class="giHeader" src="${e.grid.banner}" alt="Tab strip">`:''}<button class="${e.checked?'':'primary'}" data-grid-review="${i}">${e.checked?'Edit':'Review'} ${e.grid.n} × ${e.grid.n} grid</button></div>`:e.tab?`<details><summary>Review ${Object.keys(e.q).length} counts</summary><div class="batchCounts">${Object.keys(e.q).map((name,j)=>`<label>${esc(name)}<input type="number" min="0" max="99999999" step="1" data-row="${i}" data-col="${j}" value="${esc(e.q[name])}"></label>`).join('')}</div></details>`:''}
   </div>`
  }).join('')
  update()
 }
 function add(files,pasted=false){
  const ctx=state
  if(!ctx||ctx.editing)return
  const list=images(files)
  if(list.length+ctx.entries.length>100){$('batchNote').textContent='Choose up to 100 images per batch.';return}
  if(!list.length){$('batchNote').textContent='Choose PNG, JPEG or WebP screenshots.';return}
  const now=Date.now()
  for(const file of list){
   const entry={file,time:pasted||!file.lastModified?now:file.lastModified,approx:pasted||!file.lastModified}
   ctx.entries.push(entry)
   ctx.queue=ctx.queue.then(async()=>{
    if(state!==ctx||!ctx.entries.includes(entry))return
    try{Object.assign(entry,await read(file))}
    catch{entry.error='Could not open the screenshot. Try a full-resolution PNG.'}
    entry.done=true
    if(state===ctx)draw()
   })
  }
  draw()
  return ctx.queue
 }
 function open(files=[],pasted=false){
  if($('modal').open)return
  demo=null
  const ctx=state={entries:[],manual:false,queue:Promise.resolve()}
  function display(){
  show('Batch snapshot',`<div class="batchDrop"><b>One screenshot per tab</b>
   <small>Drop files, paste images or choose screenshots. All tabs in this batch share one time.</small>
   <button id="batchAdd">Choose screenshots</button><input type="file" id="batchFiles" accept="image/png,image/jpeg,image/webp" multiple hidden></div>
   <div id="batchRows"></div>
   <div class="padtop">${timeBox(Date.now())}</div>
   <small>Defaults to the latest file or paste time. Unreadable slots keep their last count. Verify large changes before saving.</small>
   <div id="batchSpan" class="gold small"></div>
   <div id="batchNote" aria-live="polite" class="padtop"></div>
   <div class="btnrow"><button id="batchSeparate">Import separately</button><button class="primary" id="batchSave">Save checkpoint</button></div>`,false,()=>{if(state===ctx)state=null})
  $('batchAdd').onclick=()=>$('batchFiles').click()
  $('batchFiles').onchange=e=>{add(e.target.files);e.target.value=''}
  $('batchRows').onclick=e=>{
   const resized=ctx.entries[+e.target.dataset.confirmSized]
   if(resized?.scaled){resized.confirmed=e.target.checked;update();return}
   const entry=ctx.entries[+e.target.dataset.gridReview]
   if(entry?.grid){
    const time=$('when').value
    ctx.editing=true
    GridImport.review(entry,grid=>{
     Object.assign(entry,gridEntry(grid,true),{reviewed:true})
     ctx.edited=true
    },()=>{
     if(state!==ctx)return
     ctx.editing=false;display()
     if(ctx.manual)$('when').value=time
     draw()
    })
    return
   }
   const i=e.target.dataset.dropShot
   if(i!=null){ctx.entries.splice(+i,1);draw()}
  }
  $('batchRows').oninput=e=>{
   const el=e.target,entry=ctx.entries[+el.dataset.row]
   if(!entry?.q)return
   const name=Object.keys(entry.q)[+el.dataset.col]
   ctx.edited=true
   entry.q[name]=/^[0-9]{1,8}$/.test(el.value)?Number(el.value):null
   update()
  }
  $('batchRows').onchange=e=>{
   const entry=ctx.entries[+e.target.dataset.row]
   if(!entry?.q)return
   const totalEl=e.target.closest('.batchEntry').querySelector('[data-totals]')
   const stats=totals(entry,Date.parse($('when').value))
   totalEl.textContent=Object.values(entry.q).filter(Boolean).length+' stacks · '+fmt(stats.total,4)+' div read'
  }
  $('when').oninput=()=>{ctx.manual=true;update()}
  $('when').onchange=update
  $('batchSave').onclick=()=>{
   if(state!==ctx)return
   const t=Date.parse($('when').value)
   if(check(ctx.entries,t,data.s.frames,pending))return update()
   const frames=prepare(ctx.entries,t,data.s.frames,ctx.manual)
   for(const entry of ctx.entries)if(entry.grid&&entry.reviewed)GridImport.remember(entry.grid,entry.tab)
   state=null;data.s.frames.push(...frames)
   frames.forEach((frame,i)=>ScanReview.record(data.s,frame,ctx.entries[i].checks))
   lastScan='Checkpoint saved · '+frames.length+' tab'+(frames.length===1?'':'s')+' at '+stamp(t)+'.'+(ctx.entries.some(e=>e.notes.length)?' Some slots were skipped. Check the counts in Timeline.':'')
   filterTab='';page='session';closeModal();save();toast('Checkpoint saved')
  }
  $('batchSeparate').onclick=()=>{
   if(state!==ctx||!ctx.entries.length||ctx.entries.some(e=>!e.done))return
   if(ctx.edited&&!confirm('Separate import rescans the original files and discards edits to this batch. Continue?'))return
   state=null
   for(const e of [...ctx.entries].sort((a,b)=>a.time-b.time))jobs.push({file:e.file,t:e.time,via:'Import',approx:e.approx})
   page='session';closeModal()
  }
  }
  display();draw()
  if(files.length)return add(files,pasted)
 }
 return {open,read,add,check,prepare,get opened(){return !!state}}
})()
