'use strict'
const Liquidation=(()=>{
 const defaults=()=>({gains:false,min:0.5,cut:0,hide:false,qty:Object.create(null)})
 const clamp=(value,limit)=>Math.max(0,Math.min(limit,Number(value)||0))
 const money=n=>n>0&&n<0.000001?'<0.000001':fmt(n,n<0.1?6:n<1?4:2)
 // Net transfers across tabs before applying the gain filter. A new tab has no gains.
 function plan(r,options={}){
  const o={...defaults(),...options}, lots=new Map(), rows=[], cut=clamp(o.cut,99)
  let missing=0,hidden=0,total=0,gross=0,count=0,flagged=0
  for(const row of r.rows){
   const key=slug(row.name)
   if(key==='divine-orb')continue
   if(!lots.has(key))lots.set(key,{key,name:row.name,div:row.div,source:row.source,time:row.time,
    volume:row.volume,thin:row.thin,stock:0,gain:0,tabs:[]})
   const x=lots.get(key)
   x.stock+=row.last
   x.gain+=row.last-row.first
   if(row.last>0)x.tabs.push({name:row.tab,n:row.last,t:row.t})
  }
  for(const x of lots.values()){
   x.available=o.gains?clamp(x.gain,x.stock):x.stock
   if(!x.available)continue
   if(!Number.isFinite(x.div)||x.div<=0){missing++;continue}
   x.value=x.available*x.div
   if(x.value<Math.max(0,Number(o.min)||0))continue
   x.notes=[]
   if(x.thin||Number.isFinite(x.volume)&&x.volume<5)x.notes.push('Thin market')
   if(!Number.isFinite(x.volume))x.notes.push('No volume data')
   const when=+new Date(x.time)
   if(!when)x.notes.push('Undated')
   else if((o.now??r.end)-when>3*3600000)x.notes.push('Over 3h old')
   if(o.hide&&x.notes.length){hidden++;continue}
   x.sell=Math.floor(clamp(o.qty?.[x.key]??x.available,x.available))
   x.net=x.sell*x.div*(1-cut/100)
   if(x.sell){
    count++
    if(x.notes.length)flagged++
    gross+=x.sell*x.div
    total+=x.net
   }
   rows.push(x)
  }
  rows.sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name))
  return {rows,missing,hidden,cut,gross,total,count,flagged}
 }
 let sessionId,options=defaults()
 function display(s,r){
  const root=$('liquidation'),now=Date.now()
  if(sessionId!==s.id){sessionId=s.id;options=defaults()}
  if(!r.rows.length){
   root.innerHTML=`<div class="panel"><h2>Plan your first sale</h2>
    <p>Add a stash screenshot to rank stacks by their estimated Divine value.</p>
    <div class="hl"><button class="primary" data-action="import">Add screenshot</button>
    <button data-action="demo">Try example</button></div></div>`
   return
  }
  const active=root.contains(document.activeElement)?document.activeElement:null
  const restore=active?.id
  const draft=active?.type==='number'?active.value:null
  root.innerHTML=`<div class="panel">
   <div class="row"><div><small>Estimated proceeds</small>
    <h2 id="liqTotal" aria-live="polite"></h2><small id="liqGross"></small></div>
    <div class="hl"><button class="link" id="liqReset">Reset plan</button>
    <button class="primary" id="liqCopy">Copy sell list</button></div></div>
   <div class="hl liq-filters">
    <label>Inventory<select id="liqMode"><option value="all">All holdings</option>
     <option value="gain" ${options.gains?'selected':''}>Session gains only</option></select></label>
    <label>Min stack (div)<input id="liqMin" type="number" min="0" step="any" value="${options.min}"></label>
    <label>Discount (%)<input id="liqCut" type="number" min="0" max="99" step="any" value="${options.cut}"></label>
    <label class="inline"><input id="liqHide" type="checkbox" ${options.hide?'checked':''}>Hide flagged prices</label>
   </div>
   <p id="liqInfo"></p>
   <div id="liqRows"></div>
   <p>Adjust Sell to keep part of a stack. The minimum uses its full eligible value before your discount. Divine Orbs are excluded.</p>
   <small>Prices are estimates. Check flagged quotes and available stock before trading. Copying this list leaves your stash and ledger unchanged.</small>
  </div>`
  let p
  function paint(totalsOnly=false){
   p=plan(r,{...options,now})
   $('liqTotal').textContent=money(p.total)+' div'
   $('liqGross').textContent=`${p.count} selected · ${money(p.gross)} div before discount · ${p.flagged} flagged`
   $('liqCopy').disabled=!p.count
   if(totalsOnly)return
   $('liqInfo').textContent=[options.gains?'Positive changes since each item’s first count, combined across tabs.':'Latest counts combined across tabs.',
    p.missing?`${p.missing} unpriced and excluded.`:'',p.hidden?`${p.hidden} flagged and hidden.`:''].filter(Boolean).join(' ')
   $('liqRows').innerHTML=p.rows.length?`<div class="table"><table aria-label="Sell list ranked by eligible value">
    <thead><tr><th>Item &amp; last count</th><th>Eligible</th><th>Sell</th><th>Est. div</th><th>Div per item · quote</th></tr></thead>
    <tbody>${p.rows.map(x=>`<tr>
     <td><b>${esc(x.name)}</b>${x.tabs.map(t=>`<small>${esc(t.name)} × ${fmt(t.n)} · ${stamp(t.t)}</small>`).join('')}</td>
     <td data-title="Eligible">${fmt(x.available)}</td>
     <td data-title="Sell"><input class="liq-qty" type="number" id="liqQty-${x.key}" data-key="${x.key}" aria-label="Sell ${esc(x.name)}" value="${x.sell}" min="0" max="${x.available}" step="1"></td>
     <td data-title="Est. div" class="pos" id="liqNet-${x.key}">${esc(money(x.net))}</td>
     <td data-title="Div per item">${esc(money(x.div))}<small>${esc(x.source)}${x.time?' · '+stamp(x.time):''}</small>
      ${x.notes.length?`<small class="gold">${x.notes.join(' · ')}</small>`:''}</td>
    </tr>`).join('')}</tbody></table></div>`:
    '<p class="muted">No eligible stacks. Check your filters, balances and prices.</p>'
  }
  $('liqMode').onchange=e=>{options.gains=e.target.value==='gain';options.qty=Object.create(null);paint()}
  $('liqHide').onchange=e=>{options.hide=e.target.checked;paint()}
  for(const [id,key,max] of [['liqMin','min',Number.MAX_VALUE],['liqCut','cut',99]]){
   const input=$(id)
   input.oninput=()=>{options[key]=clamp(input.value,max);paint()}
   input.onchange=()=>{input.value=options[key]}
  }
  $('liqRows').oninput=e=>{
   const el=e.target,key=el.dataset.key
   if(!key)return
   options.qty[key]=Math.floor(clamp(el.value,+el.max))
   paint(true)
   const x=p.rows.find(a=>a.key===key)
   if(x)$('liqNet-'+key).textContent=money(x.net)
  }
  $('liqRows').onchange=e=>{
   const key=e.target.dataset.key
   if(key)e.target.value=options.qty[key]
  }
  $('liqReset').onclick=()=>{options=defaults();display(s,r)}
  $('liqCopy').onclick=async()=>{
   const list=[`${typeof demo!=='undefined'&&demo?'EXAMPLE · ':''}Kambingan Ledger · ${stamp(r.end)} · ${p.cut}% discount`,
    ...p.rows.filter(x=>x.sell).map(x=>`${x.sell} × ${x.name} ≈ ${money(x.net)} div${x.notes.length?' (verify price)':''}`),
    `Estimated proceeds ≈ ${money(p.total)} div`].join('\n')
   try{await navigator.clipboard.writeText(list);toast('Sell list copied')}
   catch{show('Copy sell list',`<textarea readonly id="liqText" aria-label="Sell list" rows="10">${esc(list)}</textarea>`);$('liqText').select()}
  }
  paint()
  if(restore&&$(restore)){
   const el=$(restore)
   if(draft!==null&&+draft===+el.value)el.value=draft
   el.focus({preventScroll:true})
  }
 }
 return {display,plan}
})()
