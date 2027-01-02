'use strict'
// Free-placement grids. Only compact numeric matches and the ledger's totals persist.
const GridImport=(()=>{
 const kind=n=>n===12?'Normal':'Quad'
 const norm=s=>String(s||'').trim().toLowerCase()
 const validLabel=s=>typeof s==='string'&&s.trim()&&s.length<=100&&!/[\x00-\x1f\x7f]/.test(s)&&!['__proto__','constructor','prototype'].includes(norm(s))
 const isItem=s=>String(s).trim()&&s.length<=160&&uniqueName(s.trim())&&!/[\x00-\x1f\x7f]/.test(s)
 const ready=c=>isItem(c.name)&&/^[1-9]\d{0,7}$/.test(String(c.value))
 function names(n){
  return [...new Set([...data.s.frames.filter(f=>f.grid===n).map(f=>f.tab),...(device.gridTabs||[]).filter(t=>t.n===n).map(t=>t.tab)])]
 }
 // Match only the selected button. Legacy whole strips may suggest a name,
 // but never authorize an unattended scan. Keep collisions until resolved.
 function suggest(n,sig,key){
  const known=(device.gridTabs||[]).filter(t=>t.n===n&&validLabel(t.tab))
  const close=known.map(t=>({tab:t.tab,d:SmartTab.distance(key,t.key)}))
   .filter(t=>t.d<=1.3).sort((a,b)=>a.d-b.d)
  if(close.length>1)return {tab:'',matched:false,ambiguous:true}
  if(close.length&&close[0].d<=1)return {tab:close[0].tab,matched:true}
  const legacy=sig?known.filter(t=>!t.key&&Array.isArray(t.sig)&&Digits.distance(sig,t.sig)<1):[]
  if(!close.length&&legacy.length===1)return {tab:legacy[0].tab,matched:false}
  return {tab:names(n).length?'':kind(n)+' 1',matched:false}
 }
 function validTab(tab,n){
  if(!validLabel(tab))return 'Enter a name for this stash tab.'
  if(automaticTabs.some(name=>slug(name)===slug(tab))||device.tabs.some(t=>norm(t.name)===norm(tab))||
   data.s.frames.some(f=>norm(f.tab)===norm(tab)&&f.grid!==n&&(f.grid||f.via!=='Chat'))||(device.gridTabs||[]).some(t=>norm(t.tab)===norm(tab)&&t.n!==n))
    return 'Choose a different name. This one belongs to another tab layout.'
  return ''
 }
 function sample(pic,x,y,w,h,m,n){
  const a=[]
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){
   const start=Math.max(0,Math.round(x+i*w/m)),end=Math.min(pic.width,Math.round(x+(i+1)*w/m))
   const top=Math.max(0,Math.round(y+j*h/n)),bottom=Math.min(pic.height,Math.round(y+(j+1)*h/n))
   let r=0,g=0,b=0
   for(let v=top;v<bottom;v++)for(let u=start;u<end;u++){
    const k=(v*pic.width+u)*4
    r+=pic.data[k];g+=pic.data[k+1];b+=pic.data[k+2]
   }
   const area=Math.max(1,(end-start)*(bottom-top))
   a.push(Math.round(r/area),Math.round(g/area),Math.round(b/area))
  }
  return a
 }
 function localName(sig,known){
  if(!Digits.distinctive(sig))return ''
  let first=10,second=10,hit=''
  for(const a of known){
   const d=Digits.distance(sig,a.sig)
   if(d<first){
    if(a.name!==hit)second=first
    first=d;hit=a.name
   }else if(a.name!==hit&&d<second)second=d
  }
  return first<7&&second-first>2?hit:''
 }
 function scan(pic,source){
  const box=GridLocator.locate(pic)
  if(!box)return null
  const {x,y,n,step}=box,len=n*step,head=len*28/630
  const hasHeader=y>=head&&x>=-1&&x+len<=pic.width+1
  const key=hasHeader?SmartTab.extract(pic,box):null
  const legacy=(device.gridTabs||[]).some(t=>t.n===n&&!t.key&&t.sig)
  const sig=legacy&&hasHeader?sample(pic,x,y-head,len,head,112,5):null
  const grid={n,cells:[],key,...suggest(n,sig,key)}
  if(source){
   const crop=(sx,sy,w,h,pw,ph)=>{
    const out=createCanvas(pw,ph)
    out.getContext('2d').drawImage(source,sx,sy,w,h,0,0,pw,ph)
    return out.toDataURL('image/png')
   }
   if(hasHeader)grid.banner=crop(x,y-head,len,head,630,28)
   grid.image=crop(x,y,len,len,768,768)
  }
  const learned=device.gridIcons||[]
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
   if(!GridLocator.occupied(pic,box,r,c))continue
   const token=sample(pic,x+(c+.1)*step,y+(r+.38)*step,.8*step,.54*step,6,5)
   const name=localName(token,learned)||GridIcons.identify(pic,box,r,c)||''
   const read=GridCount.read(pic,box,r,c)
   grid.cells.push({r,c,token,name,sourceName:name,value:read?.ok&&read.count?String(read.count):'',hint:read?.count||''})
  }
  return grid
 }
 // One total per item regardless of where the player sorted or split it.
 // Never replace a balance with a partial stack of the same item.
 function compute(grid){
  const ignored=new Set(),counts=new Map()
  let skipped=0,unresolved=0,unpriced=0,value=0
  for(const cell of grid.cells){
   if(cell.deleted)continue
   if(!cell.skip&&ready(cell))continue
   if(cell.skip)skipped++
   else unresolved++
   if(cell.name.trim())ignored.add(slug(cell.name))
  }
  const complete=!grid.partial&&!(skipped+unresolved)
  for(const cell of grid.cells){
   if(cell.deleted)continue
   if(cell.skip||!ready(cell))continue
   const name=cell.name.trim(),k=slug(name)
   if(ignored.has(k))continue
   const row=counts.get(k)||{name:aliases[k]||name,qty:0}
   row.qty+=Number(cell.value)
   counts.set(k,row)
  }
  const q=Object.create(null)
  let error=''
  for(const {name,qty} of counts.values()){
   if(qty>99999999)error='A stack total exceeds 99,999,999.'
   q[name]=qty
   const p=price(name,market.rates,data.pins).div
   if(p==null)unpriced++
   else value+=qty*p
  }
  // A verified full grid also confirms the raw Divine balance, even when empty.
  if(complete&&!counts.has('divine-orb'))q['Divine Orb']=0
  if(unresolved)error=`Review ${unresolved} cell${unresolved===1?'':'s'} or skip them to save a partial scan.`
  else if(!complete&&!counts.size)error='No complete item totals yet. Enter a name and count, or skip the screenshot.'
  if(Object.keys(q).length>600)error='Keep up to 600 distinct items in a snapshot.'
  return {q,skipped,unresolved,unpriced,value,complete,error,kinds:counts.size,ignored}
 }
 function assessGrid(grid,t,tab,result){
  const last=ordered(data.s).filter(f=>norm(f.tab)===norm(tab)&&f.t<=t)
  if(result.error)return result.error
  const prior=Object.create(null)
  for(const f of last){
   if(f.complete)for(const k in prior)delete prior[k]
   for(const [name,n] of Object.entries(f.q))prior[slug(name)]=n
  }
  const next=new Map(Object.entries(result.q).map(([name,v])=>[slug(name),[name,v]]))
  if(result.complete&&Object.keys(prior).some(k=>prior[k]&&!next.has(k)))return 'An item disappeared. Check the tab name and confirm the removal.'
  for(const [k,[name,n]] of next){
   const d=n-(prior[k]||0),unit=price(name,market.rates,data.pins)
   if(!d)continue
   if(unit.div==null||unit.thin||unit.div>=JACKPOT_DIV||Math.abs(d*unit.div)>=100||['mirror-of-kalandra','hinekoras-lock'].includes(k))
    return 'Check the count and price for '+name+'.'
   if(d<0&&(n===0||!result.complete||Math.abs(d)>10))return 'Check the lower balance for '+name+'.'
  }
  if(!grid.matched&&last.length)return 'Confirm the tab name to compare with its previous balance.'
  return ''
 }
 function remember(grid,tab){
  if(grid.key||grid.sig){
   const kept=(device.gridTabs||[]).filter(t=>norm(t.tab)!==norm(tab))
   const entry=grid.key?{tab,n:grid.n,key:grid.key}:{tab,n:grid.n,sig:grid.sig}
   device.gridTabs=[...kept,entry].slice(-100)
  }
  if(grid.learn){
   const entries=(device.gridIcons||[]).slice()
   for(const c of grid.cells){
    if(!c.token||c.skip||!ready(c)||c.name.trim()===c.sourceName||!Digits.distinctive(c.token))continue
    for(let i=entries.length-1;i>=0;i--)if(Digits.distance(entries[i].sig,c.token)<5)entries.splice(i,1)
    entries.push({name:c.name.trim(),sig:c.token})
   }
   device.gridIcons=entries.slice(-200)
  }
  persist()
 }
 const fields=(g,result)=>({grid:g.n,complete:result.complete})
 function accept(grid,job){
  const {t,via,approx}=job,tab=grid.tab
  const result=compute(grid)
  const reason=(grid.ambiguous?'Several saved tabs look alike. Choose the correct tab name.':'')||validTab(tab,grid.n)||assessGrid(grid,t,tab,result)||(!grid.matched?'Confirm the name of this '+kind(grid.n).toLowerCase()+' tab.':'')
  if(grid.matched&&!result.error&&via==='Companion'&&Companion.duplicate(data.s,tab,result.q,t))return 'duplicate'
  if(!reason&&!pending.some(p=>norm(p.tab)===norm(tab))){
   lastScan=tab+' · '+result.kinds+' item types read in a '+grid.n+' × '+grid.n+' grid.'
   return commitShot(tab,t,result.q,via,null,approx,false,fields(grid,result))?'saved':'duplicate'
  }
  const item={grid,tab,t,via,approx,reason:reason||'Review the earlier grid first'}
  pending.push(item)
  if(via==='Import')reviewGrid(item)
  else render()
  return 'review'
 }
 function reviewGrid(item,onDone,onBack){
  const batch=!!onDone,g={...item.grid,cells:item.grid.cells.map(c=>({...c}))}
  const n=g.n,occupied=g.cells.filter(a=>!a.manual).length
  const old=item.old
  const title=kind(n)+' tab · '+n+' × '+n
  const labelList=names(n)
  const rowLabel=c=>c.manual?'Added':`R${c.r+1} · C${c.c+1}`
  const remove=()=>{pending=pending.filter(a=>a!==item)}
  const order=g.cells.map((c,i)=>i).sort((i,j)=>Number(ready(g.cells[i]))-Number(ready(g.cells[j])))
  const thumb=g.image?`<div class="giMap"><img src="${g.image}" alt="Detected stash grid"><div id="giMark" hidden></div></div>`:''
  show(old?'Edit '+title:title,`<div class="giLayout${g.image?'':' giEdit'}">
    <div class="giLeft">
     ${g.banner?`<img alt="Captured tab names" class="giHeader" src="${g.banner}">`:''}
     ${thumb}
     <div class="giCaption">${old?'Saved item totals':`${occupied} occupied · ${n*n-occupied} empty cells`}</div>
     <label>Tab name<input id="giTab" list="giTabs" maxlength="100" autocomplete="off" value="${esc(g.tab)}" placeholder="Name this tab"></label>
     <datalist id="giTabs">${labelList.map(a=>`<option value="${esc(a)}"></option>`).join('')}</datalist>
     <small>${old?'Use the original name to keep the balance linked.':g.matched?'Selected tab recognized. Check its name.':g.ambiguous?'Several tabs look alike. Choose the correct name or give them distinct labels in game.':g.key?'Confirm a unique name. Ledger remembers this selected label on this device.':'Check the name manually. Keep the selected label and the top edge of the grid visible for recognition.'}</small>
     ${batch?'':timeBox(item.t)}
     ${!old?`<label class="inline giChoice"><input type="checkbox" id="giLearn"${g.learn?' checked':''}> Remember corrected icons on this device</label>`:''}
    </div>
    <div class="giRight">
     <div class="row"><h3>${old?'Item totals':'Review stacks'}</h3><span class="tag" id="giValue"></span></div>
     ${item.reason&&!compute(g).error?`<p class="small gold" id="giReason">${esc(item.reason)}</p>`:''}
     <p class="small">${old?'Enter the total for each item. Removing an item from a complete grid sets it to zero.':occupied?`Check the highlighted cells first. Use one entry for a multi-cell item and skip its other cells. A tab’s listing price never sets its value.`:'This grid looks empty. Saving confirms a zero balance for this tab. Check that the whole grid is visible.'}</p>
     <div class="hl giTools">
       ${old?'':`<button id="giOne" class="link">Set blank counts to 1</button><button id="giSkip" class="link">Skip unresolved</button>`}
       <button class="link" id="giAdd">+ Add item</button>
     </div>
     <div class="giList" id="giList"></div>
     ${!old?`<div class="small" id="giMatch"></div>`:''}
     <div id="giInfo" role="status" class="small"></div>
     <div class="btnrow"><button id="giCancel" class="${batch?'':'warn'}">${batch?'Back to batch':old?'Delete snapshot':'Skip screenshot'}</button><button id="giSubmit" class="primary">${batch?'Use these counts':'Save snapshot'}</button></div>
    </div>
   </div>`,true,onBack)
  const list=$('giList')
  let focused=-1
  const update=()=>{
   const result=compute(g)
   const tab=$('giTab').value.trim()
   const err=validTab(tab,n)||result.error
   const {kinds,value,unpriced,skipped,unresolved}=result
   $('giValue').textContent=`${kinds} item type${kinds===1?'':'s'} · ${fmt(value,4)} div`
   $('giSubmit').disabled=!!err
   const issue=err||assessGrid(g,batch?item.time:Date.parse($('when').value),tab,result)
   const notes=[issue!==$('giReason')?.textContent?issue:'',skipped||g.partial?'Partial scan. Unseen items keep their earlier balances.':'',result.ignored.size?'Items with skipped stacks are left out entirely.':'',unpriced?unpriced+' unpriced. Set a price in Items by tab.':''].filter(Boolean)
   $('giInfo').textContent=notes.join(' ')||'Complete grid. Identical stacks are added together.'
   $('giInfo').className='small '+(notes.length?'gold':'pos')
   if(!old){
    $('giOne').hidden=!g.cells.some(c=>!c.deleted&&!c.skip&&!c.value)
    $('giSkip').hidden=!unresolved
   }
   return result
  }
  function focus(i){
   focused=i
   const c=g.cells[i]
   if(!c||old)return
   const mark=$('giMark')
   if(mark){
    mark.hidden=!!c.manual
    if(!c.manual)mark.style.cssText=`left:${c.c*100/n}%;top:${c.r*100/n}%;width:${100/n}%;height:${100/n}%`
   }
   const similar=c.token&&Digits.distinctive(c.token)&&isItem(c.name)&&!c.skip?g.cells.filter(k=>k!==c&&!k.skip&&!k.name&&k.token&&Digits.distance(k.token,c.token)<6):[]
   $('giMatch').innerHTML=similar.length?`<button class="link" id="giFill">Use ${esc(c.name.trim())} for ${similar.length} matching icon${similar.length===1?'':'s'}</button>`:''
   if(similar.length)$('giFill').onclick=()=>{
    for(const k of similar)k.name=c.name.trim()
    draw();focus(i)
   }
  }
  function draw(){
   list.innerHTML=order.map(i=>{
    const a=g.cells[i],pos=rowLabel(a)
    const preview=a.manual?'':`<span class="giIcon" style="background-size:${n*100}% ${n*100}%;background-position:${a.c*100/(n-1)}% ${a.r*100/(n-1)}%"></span>`
    return `<div class="giCell${ready(a)?'':' giUnsure'}${a.skip?' giSkipped':''}" data-cell="${i}">
      <span class="giSpot">${preview}<small>${pos}</small></span>
      <input aria-label="Item ${pos}" list="names" data-field="name" autocomplete="off" placeholder="Item name" maxlength="160" value="${esc(a.name)}"${a.skip?' disabled':''}>
      <input aria-label="Quantity ${pos}" type="number" min="1" max="99999999" step="1" data-field="value" placeholder="${a.hint?esc(a.hint)+'?':'Qty'}" value="${esc(a.value)}"${a.skip?' disabled':''}>
      <button class="link" data-omit="${i}">${a.skip?'Undo':a.manual?'Remove':'Skip'}</button>
    </div>`
   }).join('')
   if(g.image)list.style.setProperty('--grid-img','url("'+g.image+'")')
   update()
  }
  list.oninput=e=>{
   const wrap=e.target.closest('[data-cell]'),field=e.target.dataset.field
   if(!wrap||!['value','name'].includes(field))return
   const i=+wrap.dataset.cell,c=g.cells[i]
   c[field]=e.target.value
   wrap.classList.toggle('giUnsure',!ready(c))
   focus(i);update()
  }
  list.onfocusin=e=>{const el=e.target.closest('[data-cell]');if(el)focus(+el.dataset.cell)}
  list.onclick=e=>{
   const k=e.target.dataset.omit
   if(k==null)return
   const a=g.cells[+k]
   if(a.manual&&!a.skip){
    order.splice(order.indexOf(+k),1)
    a.deleted=true
   }else a.skip=!a.skip
   draw();focus(-1)
   if(!old)$('giMatch').innerHTML=''
  }
  $('giAdd').onclick=()=>{
   const i=g.cells.length
   g.cells.push({name:'',manual:true,value:''});order.push(i)
   draw()
   list.querySelector(`[data-cell="${i}"] input`)?.focus()
  }
  if(!old){
   $('giOne').onclick=()=>{for(const c of g.cells)if(!c.deleted&&!c.skip&&!c.value)c.value='1';draw()}
   $('giSkip').onclick=()=>{for(const c of g.cells)if(!ready(c)&&!c.deleted)c.skip=true;draw()}
   $('giLearn').onchange=e=>g.learn=e.target.checked
  }
  $('giTab').oninput=update
  $('giCancel').onclick=()=>{
   if(!batch){
    if(old){
     if(!confirm('Delete this snapshot and recalculate the session?'))return
     data.s.frames=data.s.frames.filter(f=>f!==old)
     ScanReview.forget(data.s,old)
    }
    remove()
    if(old)save()
    else render()
   }
   closeModal()
  }
  $('giSubmit').onclick=()=>{
   const result=update()
   if($('giSubmit').disabled)return
   g.tab=$('giTab').value.trim()
   g.cells=g.cells.filter(c=>!c.deleted)
   if(batch){onDone(g,result);closeModal();return}
   const time=Date.parse($('when').value)
   if(!Number.isFinite(time))return toast('Check the capture time.')
   const label=result.complete?'Complete grid':'Partial grid. Unseen balances kept'
   if(!commitShot(g.tab,time,result.q,item.via,old,!!(item.approx&&time===item.t),false,fields(g,result)))return
   if(!old)remember(g,g.tab)
   remove()
   lastScan=g.tab+' · '+label+' · '+result.kinds+' item types.'
   render();closeModal()
  }
  draw()
  if(order.length)focus(order[0])
 }
 function edit(f){
  const cells=Object.entries(f.q).filter(([,n])=>n>0).map(([name,n])=>({manual:true,name,value:String(n)}))
  reviewGrid({tab:f.tab,t:f.t,old:f,via:f.via,approx:f.approx,grid:{n:f.grid,tab:f.tab,partial:!f.complete,cells}})
 }
 function panel(){
  return `<div class="panel giPanel"><div class="row"><h2>Normal &amp; quad tabs</h2><span class="tag">Smart recognition</span></div>
   <div class="giSizes">${[12,24].map(n=>`<div><span class="giGlyph" style="--s:${100/n}%"></span><div><b>${kind(n)} · ${n} × ${n}</b><small>${n*n} cells</small></div></div>`).join('')}</div>
   <p>Capture the whole grid with its selected label visible. Confirm a unique name once. Ledger can recognize that label even after you scroll the tab row. Review any unclear match.</p>
   <p class="small">${GridIcons.names.length} built-in item matches. Review unfamiliar icons and small numbers. Gear rolls and tab selling prices are excluded. Skipping cells keeps unseen balances unchanged.</p>
   <div class="hl"><button data-action="import" class="primary">Scan a tab</button><button data-action="batch">Scan several</button></div>
   ${device.gridTabs?.length?`<details class="sep"><summary>Manage saved labels (${device.gridTabs.length})</summary>${device.gridTabs.map(t=>`<div class="strip"><div><b>${esc(t.tab)}</b><small>${kind(t.n)} · ${t.key?'Selected label':'Confirm on next scan'}</small></div><button class="link" data-action="forgetGrids" data-match-name="${esc(t.tab)}">Forget</button></div>`).join('')}</details>`:''}
   ${(device.gridTabs||[]).length||device.gridIcons?.length?`<div class="row sep"><small>${device.gridTabs?.length||0} saved labels · ${device.gridIcons?.length||0} custom icons on this device</small><button class="link" data-action="forgetGrids">Forget matches</button></div>`:''}</div>`
 }
 function forget(name){
  if(name!=null){
   if(confirm('Forget the saved label for '+name+'? Saved balances will stay in your ledger.')){
    device.gridTabs=(device.gridTabs||[]).filter(t=>t.tab!==name);persist();render()
   }
   return
  }
  if(confirm('Forget all tab labels and custom item matches on this device? Saved balances will stay in your ledger.')){
   delete device.gridTabs;delete device.gridIcons;persist();render()
  }
 }
 return {scan,accept,compute,assessGrid,validTab,remember,fields,review:reviewGrid,edit,panel,forget,kind}
})()
