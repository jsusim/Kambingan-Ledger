'use strict'
const $=id=>document.getElementById(id)
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=(x,d=2)=>x==null||!Number.isFinite(x)?'—':x.toLocaleString('en-US',{maximumFractionDigits:d})
const sign=(x,d=2)=>x==null?'—':(x>0?'+':'')+fmt(x,d)
const tone=x=>x<0?'neg':x>0?'pos':''
const stamp=(t,day=true)=>t&&isFinite(+new Date(t))?new Date(t).toLocaleString('en-GB',{...(day?{day:'numeric',month:'short'}:{}),hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'—'
const z=n=>String(n).padStart(2,'0')
function elapsed(t){const s=Math.floor(t/1000);return z(Math.floor(s/3600))+':'+z(Math.floor(s%3600/60))+':'+z(s%60)}
let device=get('layouts',{tabs:[],since:0,watch:false}),data=get('data',{s:session(),history:[],pins:{},revision:0})
const startWithGuide=location.hash==='#guide',startWithDiscord=location.hash==='#discord',startWithCompanion=location.hash==='#companion'
const linkPage=()=>StrategyUI.sectionFor(location.hash)?'strategies':['#liquidation','#analytics','#changelog','#history','#tabs'].includes(location.hash)?location.hash.slice(1):'session'
let page=linkPage(),demo=null,seriesKey='gain',dirty=!!get('dirty',false),busy=false,conflict=null,cloud='Saved on this PC',loaded=true,rev=0,delayed=null
let paused='',skipped=0,lastScan='',pending=[],jobs=[],running=false,afterClose=null
let market=get('market',{rates:START_RATES,warning:'Using Dec 31, 2026 reference prices.'}),fetching=false,flash
function toast(t){clearTimeout(flash);$('toast').textContent=t;$('toast').hidden=false;flash=setTimeout(()=>$('toast').hidden=true,4300)}
function show(title,html,wide=false,onClose=null){
 $('modalTitle').textContent=title;$('content').innerHTML=html;$('modal').classList.toggle('wide',wide)
 afterClose=onClose;if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0
}
function closeModal(){$('modal').close()}
$('close').onclick=closeModal
$('modal').onclose=()=>{let fn=afterClose;afterClose=null;$('content').replaceChildren();fn?.();pump()}
function persist(){put('layouts',device)}
function priceInfo(){
 const names=[...new Set([...knownNames,...FixedTabs.names,...GridIcons.names,...(device.gridIcons||[]).map(x=>x.name),...Object.values(market.rates).map(x=>x.name)])]
 $('names').innerHTML=names.filter(Boolean).map(x=>'<option value="'+esc(x)+'"></option>').join('')
}
// Launch, timers, manual checks and Finish share one request. Finishing must
// wait for an in-flight check instead of reading the previous market.
function refresh(){
 if(fetching)return fetching
 fetching=checkMarket().finally(()=>{
  fetching=false;render()
  if($('marketDetail'))priceDialog()
 })
 render()
 return fetching
}
async function checkMarket(){
 try{
  const next=await desktopPrices()
  const quotes=Object.values(next?.rates||{})
  if(Array.isArray(next?.rates)||!quotes.length||quotes.some(q=>!Number.isFinite(q?.div)||q.div<0||q.div>1e10||typeof q.source!=='string'))throw Error()
  if(!next.checked&&market.checked){
   market.warning='Using cached prices. The exchange could not be reached.'
   return false
  }
  market=next
  put('market',market);priceInfo()
  try{MarketAlerts.observe(next)}catch{ /* A bad alert sample must never interrupt finishing a run. */ }
  return true
 }catch{
  market.warning=market.checked?'Price check failed. Using cached prices.':'Price check failed. Using Dec 31, 2026 reference prices.'
  return false
 }
}
function priceDialog(){
 show('League prices',`<div id="marketDetail"><h3>Conquerors of Wraeclast</h3>
 <p><a href="https://poe.ninja/poe2/economy/conquerorsofwraeclast/currency" target="_blank" rel="noreferrer">poe.ninja</a> is the preferred source for currency, fragments, Abyss, Ritual, Forgemarks, Expedition, Verisium and Delirium. POE 2 Economy fills gaps. Checks run on launch, every 15 minutes and before a session is saved to History. The ledger respects each source’s cache. PoE 2 prices usually change hourly.</p>
 <div class="soft recon"><div class="row">Currency source <b>${esc(market.source||'Reference')}</b></div>
 ${(market.sources||[]).map(f=>`<div class="row">${esc(f.name)} <b>${f.available?'poe.ninja · '+stamp(f.checked,false):'Fallback'}</b></div>`).join('')}</div>
 <p class="small padtop">The tracker uses each exchange line’s value in Divine Orbs. A quote timestamp can be the check time when no source timestamp is supplied. A poe.ninja volume below 5 div is flagged for review.</p>
 <div class="soft recon"><div class="row">Source last modified <b>${stamp(market.updatedAt)}</b></div><div class="row">Unique items & tablets <b>${stamp(market.uniqueTime)}</b></div><div class="row">Last successful check <b>${stamp(market.checked)}</b></div></div>
 <div class="notice">${esc(market.warning)}</div>
 <div class="btnrow"><button id="reload" class="primary" ${fetching?'disabled':''}>${fetching?'Checking…':'Check prices'}</button></div>
 <h3 class="sep">Optional file import</h3><p>You can import a saved poe.ninja exchange overview JSON. Alternatively, save <a target="_blank" rel="noreferrer" href="${FEED}prices.json">prices.json</a> or <a target="_blank" rel="noreferrer" href="${FEED}uniques.json">uniques.json</a> from POE 2 Economy. Imported prices last until the next successful automatic update.</p>
 <button id="loadprices">Import price file</button><p class="sep">Use an item's unit price to set or clear a fixed override. Overrides stay in effect across sessions.</p>${Object.keys(data.pins).map(k=>`<div class="strip">${esc(market.rates[k]?.name||k)} <button class="link" data-pin="${esc(k)}">${fmt(data.pins[k],6)} div</button></div>`).join('')}</div>`)
 $('reload').onclick=refresh;$('loadprices').onclick=()=>$('ratefile').click()
}
$('prices').onclick=priceDialog
$('ratefile').onchange=async e=>{
 let file=e.target.files[0];e.target.value='';if(!file)return
 try{
 let json=JSON.parse(await file.text()),rates=json.core?ninjaRates(json,json.updatedAt||null,'poe.ninja · Imported'):ratesFrom(json,'Imported')
 market={...market,rates:{...market.rates,...rates},warning:'Includes manually imported prices. Check timestamps in the item table.'}
 priceInfo();render();priceDialog()
 }catch{alert('Expected a poe.ninja exchange overview, POE 2 Economy prices.json or uniques.json.')}
}
function override(name){
 const k=slug(name),p=price(name,market.rates,{})
 show(name,`<p>Source value · ${fmt(p.div,7)} div each · ${esc(p.source)} ${stamp(p.time)}</p><label>Fixed price per unit in Divine Orbs<input type="number" min="0" id="fixed" step="any" value="${data.pins[k]??''}" placeholder="Use the exchange price"></label>
 <div class="btnrow"><button id="restore">Use source</button><button class="primary" id="apply">Save price</button></div>`)
 $('restore').onclick=()=>{delete data.pins[k];closeModal();save()}
 $('apply').onclick=()=>{const v=$('fixed').valueAsNumber;if(!Number.isFinite(v)||v<0||v>1e10)return alert('Enter a positive price or zero to exclude this item.');data.pins[k]=v;closeModal();save()}
}
const active=()=>demo||data.s
// Reset the previously personalized heading only. Keep layouts and ledger data.
if (Object.hasOwn(device,'dashboard')) { delete device.dashboard; persist() }
const displayTitle=()=>device.heading||'Stash Overview'
const currentName=()=>/^mainland (?:hunting|farming)$/i.test(data.s.title)?'Session '+(data.history.length+1):data.s.title
const prices=()=>demo?START_RATES:market.rates
const pins=()=>demo?{}:data.pins
function chart(points){
 let tied=points.some((p,i)=>i&&points[i-1].t===p.t),vals=points.map(a=>a[seriesKey]),lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo||1,dt=points.at(-1).t-points[0].t||1
 const coords=points.map((p,i)=>[16+665*(tied?i/(points.length-1):(p.t-points[0].t)/dt),hi===lo?76:130-112*(vals[i]-lo)/span])
 let line=coords.map(c=>c.join(',')).join(' ')
 return `<div class="row"><h2>${seriesKey==='gain'?'Stash change':'Tracked wealth'}</h2><button class="link" data-action="series">Show ${seriesKey==='gain'?'wealth':'change'}</button></div>
 <svg viewBox="0 0 697 150" class="chart" role="img" aria-label="Timeline in divines"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#78e3bb" stop-opacity=".26"/><stop offset="1" stop-color="#78e3bb" stop-opacity="0"/></linearGradient></defs>
 ${[18,74,130].map(y=>`<path d="M16 ${y}H681" stroke="#2c3a48" stroke-dasharray="4 6"/>`).join('')}
 <polygon fill="url(#area)" points="16,148 ${line} ${coords.at(-1)[0]},148"/><polyline fill="none" stroke="#86edc7" stroke-width="3.5" stroke-linejoin="round" points="${line}"/>
 ${coords.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${points.length>50?2:5}" stroke="#0e2526" stroke-width="2" fill="#96f4d2"><title>${stamp(points[i].t)} · ${fmt(vals[i])} div · ${esc(points[i].tab)}</title></circle>`).join('')}</svg>
 <div class="row small"><span>${stamp(points[0].t,false)} · ${fmt(vals[0])} div</span><b class="pos">${fmt(vals.at(-1))} div · ${stamp(points.at(-1).t,false)}</b></div>
 <div class="sep small">${seriesKey==='gain'?'Quantity changes before outside costs.':'First sight of a tab adds its opening balance.'} All points use the same unit prices. ${tied?'Shared times are shown in receipt order.':''}</div>`
}

function metric(title,n,unit,msg,cls=''){
 return `<div class="panel"><div class="caption">${title}</div><div class="metric ${cls}">${n}<span>${unit}</span></div><small>${msg}</small></div>`
}
function startHere(){
 return `<div class="grid"><div class="panel drop">
 <svg width="70" height="59" viewBox="0 0 70 59" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="5" y="6" width="48" height="37" rx="6" stroke="#487478"/><rect x="15" y="15" width="48" height="37" rx="6" fill="#163236"/><circle cx="28" cy="26" r="4"/><path d="m16 44 12-8 7 4 12-12 16 15"/></svg>
 <h2>${device.tabs.length?'Ready for your next run':'Press F8 with your stash open'}</h2>
 <p>You can also paste with <kbd>Ctrl</kbd> + <kbd>V</kbd> or choose one or more screenshots. ${automaticTabList} are automatic. Normal and quad grids work too. Confirm the tab name on the first scan. Batch snapshots combine tabs at one time. Scan the same tabs again to see div/hour.</p>
 <div class="btnrow"><button class="primary" data-action="import">Choose files</button><button data-action="restoreHistory">Restore history</button><button class="link" data-action="demo">View example</button></div>
 </div>
 <div class="panel"><div class="row"><h2>Your first farming run</h2><button class="link" data-action="guide">Take the tour →</button></div>
 <div class="steps">
 <div class="step"><span class="num">1</span><div><h3>Capture your starting stash</h3><p>Keep the full grid visible. Press <kbd>F8</kbd> once per tab. Choose Batch snapshot to save them together.</p></div></div>
 <div class="step"><span class="num">2</span><div><h3>Farm, then capture the same tabs</h3><p>Save a second checkpoint with the new counts. Check both times in Timeline.</p></div></div>
 <div class="step"><span class="num">3</span><div><h3>See your profit per hour</h3><p>Enter outside costs once. Review what earned the most and open Liquidation to plan your sales.</p></div></div>
 <button class="link" data-action="help">Desktop capture, pricing &amp; privacy</button></div></div></div>`
}
const automaticTabs=['Currency',...FixedTabs.tabs]
const automaticTabList=automaticTabs.slice(0,-1).join(', ')+' and '+automaticTabs.at(-1)
let filterTab=''
function tabValues(r){
 if(r.counts.size<2)return ''
 const tabs=Array.from(r.counts,([tab,n])=>{
  const rows=r.rows.filter(i=>i.tab===tab)
  const total=rows.reduce((s,i)=>s+i.last*(i.div||0),0),change=rows.reduce((s,i)=>s+(i.value||0),0)
  const missing=rows.filter(i=>i.last&&i.div==null).length
  return {tab,n,total,change,missing,count:rows.filter(i=>i.last).length,paired:rows.some(i=>i.n>1&&i.div!=null)}
 }).sort((a,b)=>b.total-a.total)
 return `<div class="panel"><div class="row"><h2>Wealth by tab</h2><b>${fmt(r.wealth)} div</b></div>
 <p class="small">The first scan of a tab sets its opening balance. Only later changes count toward profit. Select a tab for its items.</p>
 <div class="table"><table><thead><tr><th>Tab</th><th>Stacks</th><th>Scans</th><th>Value in div</th><th>Session Δ div</th></tr></thead>
 <tbody>${tabs.map(({tab,n,total,change,count,missing,paired})=>`<tr><td><button class="link" data-items-tab="${esc(tab)}">${esc(tab)}</button>${missing?`<small class="gold">${missing} unpriced</small>`:''}</td><td>${count}</td><td>${n}</td><td>${fmt(total,4)}</td><td class="${paired?tone(change):''}">${paired?sign(change,4):'Baseline'}</td></tr>`).join('')}</tbody></table></div></div>`
}
function breakdown(r){
 if(!r.counts.has(filterTab))filterTab=''
 const rows=r.rows.filter(a=>(!filterTab||filterTab===a.tab)&&(a.first||a.last)).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)||b.last*b.div-a.last*a.div)
 const missing=rows.filter(i=>i.div==null).length,unpaired=rows.filter(i=>i.n<2).length,stale=rows.filter(i=>i.t<r.end-300000).length
 const filters=r.counts.size<2?'':`<div class="hl padtop">${['',...r.counts.keys()].map(t=>`<button data-items-tab="${esc(t)}" aria-pressed="${filterTab===t}" class="${t===filterTab?'primary':''}">${esc(t||'All tabs')}</button>`).join('')}</div>`
 return `<div class="panel" id="itemDetail"><div class="row"><div><h2>Items by tab</h2><small>Choose a price to override it. Empty slots are tracked in the background.</small></div>
 <span class="tag">${rows.length} stacks · ${fmt(rows.reduce((s,i)=>s+i.last*(i.div||0),0),4)} div</span></div>
 ${filters}
 ${(missing||unpaired||stale)?`<div class="notice">${[missing&&missing+' unpriced',unpaired&&unpaired+' awaiting a second scan',stale&&stale+' last seen over 5 min before the newest scan'].filter(Boolean).join(' · ')}</div>`:''}

<div class="table"><table><thead><tr><th>Item / tab</th><th>Start</th><th>Latest</th><th>Change</th><th>Div each</th><th>Value now</th><th>Gain in div</th></tr></thead><tbody>
 ${rows.map(x=>`<tr><td><b>${esc(x.name)}</b><small>${esc(x.tab)} · ${stamp(x.t,false)}</small></td><td>${fmt(x.first)}</td><td>${fmt(x.last)}</td><td class="${tone(x.delta)}">${x.n<2?'—':sign(x.delta)}</td>
 <td>${demo||x.source==='Base'?fmt(x.div,6):`<button class="link" data-pin="${esc(x.name)}">${x.div==null?'Add price':fmt(x.div,7)}</button>`}<small class="${x.thin||x.source.startsWith('Reference')?'gold':''}">${esc(x.source)}${x.thin?' · Thin':''}${x.time?' · '+stamp(x.time):''}</small></td>
 <td>${fmt(x.div==null?null:x.last*x.div,5)}</td><td class="${tone(x.value)}">${x.n<2?'Baseline':sign(x.value,4)}</td></tr>`).join('')}
 </tbody></table></div></div>`
}
function flexibleSummary(r){
 const rows=CurrencyScanner.looseNames.map(n=>r.rows.find(a=>a.name===n&&slug(a.tab)==='currency')).filter(Boolean)
 if(!rows.length)return ''
 const total=rows.reduce((s,a)=>s+(a.div||0)*a.last,0),delta=rows.reduce((s,a)=>s+(a.value||0),0)
 const recorded=rows.filter(a=>a.n>1&&a.div!=null)
 return `<div class="panel"><div class="row"><h2>Flexible slots</h2><b>${fmt(total,6)} div</b></div>
 <p class="small">Included in tracked wealth · ${recorded.length?sign(delta,6)+' div since first count':'Opening balance'} · ${rows.filter(a=>a.div===null).length} unpriced. Select an item to check its icon.</p>
 <div class="table"><table><thead><tr><th>Item</th><th>Start</th><th>Latest</th><th>Div each</th><th>Stack value</th><th>Δ div</th></tr></thead><tbody>
 ${rows.map(a=>`<tr><td><a target="_blank" rel="noopener noreferrer" href="https://poe2db.tw/us/${encodeURIComponent(a.name.replaceAll(' ','_'))}">${esc(a.name)} ↗</a><small>${esc(a.source)}${a.time?' · '+stamp(a.time):''}</small></td><td>${fmt(a.first)}</td><td>${fmt(a.last)}</td><td>${fmt(a.div,7)}</td><td>${fmt(a.div==null?null:a.div*a.last,7)}</td><td class="${tone(a.value)}">${a.n===1?'—':sign(a.value,6)}</td></tr>`).join('')}</tbody></table></div></div>`
}
function pointTable(points){
 return `<div class="table"><table><thead><tr><th>Time / source</th><th>Tabs</th><th>Wealth</th><th>Interval</th><th>Δ div</th><th>Div/h</th><th>Run Δ div</th><th>Run div/h¹</th>${demo?'':'<th></th>'}</tr></thead>
 <tbody>${[...points].reverse().map(p=>`<tr><td>${p.approx?'~ ':''}${stamp(p.t)}<small>+${elapsed(p.runMs)} · ${esc(p.via||'Example')}${p.members.some(m=>m.grid&&!m.complete)?' · Partial grid':''} · ${p.members.reduce((sum,m)=>sum+Object.values(m.q).filter(Boolean).length,0)} stacks</small></td><td>${esc(p.tab)}${p.miss?`<small class="gold">${p.miss} unpriced</small>`:''}</td><td>${fmt(p.wealth)}</td><td>${p.mixed?'Mixed':p.paired?p.ms?elapsed(p.ms):'Unknown':'Baseline'}</td><td class="${tone(p.interval)}">${sign(p.interval)}</td><td class="${tone(p.rate)}">${fmt(p.rate)}</td><td>${sign(p.gain)}</td><td class="${tone(p.pace)}">${fmt(p.pace)}</td>${demo?'':`<td><button class="link" data-${p.members.length>1?'checkpoint':'edit'}="${esc(p.id)}">${p.members.length>1?'Review batch':'Review'}</button></td>`}</tr>`).join('')}</tbody></table></div><p class="small">¹ Run div/hour uses stash changes before outside costs. Session profit includes those costs.</p>`
}
function dashboard(s,r,shots){
 const points=checkpoints(shots)
 let last=points.at(-1),ok=r.paired&&r.rows.some(x=>x.n>1&&x.div!=null),rate=ok?r.rate:null
 let cards=`<div class="metrics">${metric('Estimated div/hour',fmt(rate),'div/h',r.untimed?'Waiting for elapsed time':rate==null?'Target · 20–50 div/h':(rate<20?'Below 20':rate<=50?'Within 20–50':'Above 50')+' div/h'+(r.ms<600000?' · Short run':''),rate<0?'neg':'pos')}
 ${metric('Session profit',ok?sign(r.profit):'—','div',ok?'Raw Divines · '+sign(r.raw):'After outside costs',ok?tone(r.profit):'')}
 ${metric('Tracked wealth',last?fmt(r.wealth):'—','div',last?r.rows.filter(i=>i.last).length+' stacks · '+r.missing+' unpriced':'Priced stacks only')}
 ${metric('Session duration',r.untimed?'—':elapsed(r.ms),'',last?points.length+' checkpoint'+(points.length===1?'':'s')+' · '+shots.length+' shot'+(shots.length===1?'':'s'):'Waiting for baseline')}</div>`
 if(!last)return cards+startHere()
 if(!demo)cards+=SessionPause.panel(s,r)
 if(!ok)cards+=`<div class="notice info">Next step · Stash your loot and scan the same tabs again. A second timed count unlocks div/hour. <button data-action="guide">How it works</button></div>`
 return cards+`<div class="grid"><div class="panel">${chart(points)}<div class="row padtop"><span>Last interval · ${esc(last.tab)}</span><b class="${tone(last.rate)}">${last.rate==null?last.paired?sign(last.interval)+' div · '+(last.mixed?'different intervals':'time unknown'):'Awaiting comparison':sign(last.interval)+' div in '+elapsed(last.ms)+' · '+fmt(last.rate)+' div/h'}</b></div>${Reports.pace(s,r)}</div>
 ${Reports.profitPanel(s,r)}</div>
 ${tabValues(r)}${last.members.length>1?Reports.latest(last):compareLatest(s,shots)}${flexibleSummary(r)}<div class="panel"><div class="row"><h2>Latest checkpoints</h2><button class="link" data-go="timeline">Full timeline</button></div>${pointTable(points.slice(-4))}</div>`+breakdown(r)
}
function tabsPage(r){
 return `<div class="grid"><div class="panel"><h2>Automatic tabs</h2><p>Take one screenshot per open tab. Include the whole grid and move your cursor off the items. Files can be imported together in any order.</p>
 ${automaticTabs.map(n=>`<div class="strip"><b>${n}</b><span class="small">${FixedTabs.counts[n]||37} fixed slots · ${[...r.counts.keys()].some(tab=>slug(tab)===slug(n))?'Scanned this run':'Not scanned this run'}</span></div>`).join('')}
 <p class="small"><b>Fragments</b> · Select the Fragments subtab in game. Keep all 20 slots visible. Tablets and Trials are separate layouts.</p>
 <p class="small">Both flexible Currency rows recognise ${CurrencyScanner.looseNames.map(esc).join(', ')} by icon. Keep both rows visible to total stacks across slots. Unidentified items are excluded.</p>
 <div class="btnrow"><button class="primary" data-action="import">Import screenshots</button></div>
 <h3 class="sep">Other tab layouts</h3><p>Save a unique marker for other fixed-slot tabs. F8 and imports can reuse it on this device. Check the counts if the image size changes.</p>
 ${device.tabs.map((x,i)=>`<div class="strip"><div><b>${esc(x.name)}</b><div class="small">${x.w} × ${x.h} · ${x.slots.length} slots</div><small>${x.slots.map(o=>esc(o.name)).join(', ')}</small></div><div class="hl"><button class="link" data-redraw="${i}">Remap</button><button class="link warn" data-remove="${i}">Forget</button></div></div>`).join('')||'<div class="soft padtop">No custom layouts saved.</div>'}
 <div class="btnrow"><button data-action="layout" class="primary">Add custom layout</button></div></div>
 <div>${GridImport.panel()}<div class="panel"><h2>Tracked tabs this session</h2>${[...r.counts].map(([tab,n])=>{const rows=r.rows.filter(x=>x.tab===tab);return `<div class="strip"><div>${esc(tab)}<small> · ${n} shots</small><div class="small">${fmt(rows.reduce((a,x)=>a+x.last*(x.div||0),0))} div · ${rows.filter(i=>i.last).length} stacks</div></div><b>${n>1?sign(rows.reduce((a,x)=>a+(x.value||0),0))+' div':'Baseline'}</b></div>`}).join('')||'<p>Your first screenshot starts a balance for each visible stack.</p>'}
 <div class="sep small">Use the exact same tab name in chat and on this device. Use one import method per screenshot to keep the timing accurate.</div></div></div></div>`
}
function scanCoverage(s){
 if(!s.frames.length)return ''
 const counts=new Map()
 for(const f of s.frames)counts.set(f.tab,(counts.get(f.tab)||0)+1)
 const single=[...counts].filter(([,n])=>n===1).map(([tab])=>tab)
 const missing=['Currency',...FixedTabs.tabs].filter(t=>![...counts.keys()].some(name=>slug(name)===slug(t)))
 return `<div class="notice"><b>Scan check · ${counts.size} tabs</b>
 <div>${[...counts].map(([tab,n])=>esc(tab)+' × '+n).join(' · ')}</div>
 ${missing.length?'<div>Not scanned · '+missing.join(', ')+'</div>':''}
 ${single.length?'<div>One scan sets a balance. Scan the same tab again to measure profit.</div>':''}
 <div class="small">Close this window to add any missed screenshots before finishing.</div></div>`
}
function recoveredTabs(s){
 return s.frames.filter(f=>f.recovered).map(f=>{
  const rows=Object.entries(f.q).filter(([,n])=>n>0)
  const total=rows.reduce((a,[name,n])=>a+n*(price(name,s.frozen||market.rates,s.frozen?{}:data.pins).div||0),0)
  return `<details class="small"><summary>Recovered ${esc(f.tab)} · ${fmt(total)} div · Baseline</summary>
  <div>${stamp(f.t)} · New items use recovery prices. This scan adds no profit.</div>
  ${rows.map(([name,n])=>esc(name)+' × '+fmt(n)).join(' · ')||'Empty tab'}</details>`
 }).join('')
}
function recoverTab(s){
 if(!s?.frozen||!s.frames.length)return
 const frames=ordered(s),start=frames[0].t,end=frames.at(-1).t
 show('Recover a missed tab',`<b>${esc(s.title)}</b><p>${stamp(start)} – ${stamp(end)}</p>
 <p>Add a screenshot of a fixed tab missing from this run. The balance uses saved prices where available and current quotes for new items. Profit, elapsed time and sent Discord reports stay the same.</p>
 <label>Choose a screenshot<input type="file" accept="image/webp,image/png,image/jpeg" id="recoverFile"></label>
 <div role="status" id="recoverInfo" class="small padtop"></div>
 <div id="recoverReview" hidden>${timeBox(end)}
 <div class="btnrow"><button id="recoverEnd">Use last checkpoint</button><button class="primary" id="recoverSave">Save balance</button></div></div>`)
 const file=$('recoverFile'),note=$('recoverInfo'),review=$('recoverReview'),when=$('when')
 when.min=localTime(start);when.max=localTime(end)
 let shot=null,approx=false
 const atEnd=()=>{when.value=localTime(end);approx=true}
 $('recoverEnd').onclick=atEnd
 when.oninput=()=>{approx=false}
 file.onchange=async()=>{
  shot=null;review.hidden=true;note.textContent=''
  const selected=file.files[0]
  if(!selected)return
  note.textContent='Reading the grid…'
  try{
   const c=await decode(selected)
   if(file.files[0]!==selected||$('recoverFile')!==file)return
   const found=FixedTabs.scan(pixels(c,[0,0,c.width,c.height]))
   if(!found||found.unreadable.length){note.textContent='Use a clear fixed tab with the whole grid in view. Move the cursor off items.';return}
   const {tab,q}=found
   if(s.frames.some(f=>slug(f.tab)===slug(tab))){note.textContent=tab+' is already in this run.';return}
   const items=Object.entries(q).filter(([,n])=>n).map(([name,n])=>name+' × '+fmt(n))
   note.textContent=tab+' · '+(items.join(' · ')||'Empty tab')
   shot={tab,q}
   const t=selected.lastModified
   when.value=t>=start&&t<=end?localTime(t):''
   approx=false
   if(!when.value)note.textContent+='. Choose a time within the run or use the last checkpoint as an estimate.'
   review.hidden=false
  }catch{note.textContent='Could not read this file. Try a PNG, JPEG or WebP.'}
 }
 $('recoverSave').onclick=()=>{
  if(!shot||!data.history.includes(s)||conflict)return toast('Check your saved run and try again.')
  const t=approx?end:new Date(when.value).getTime()
  const error=recoverBaseline(s,{...shot,id:id(),t,via:'Import',approx},market,data.pins)
  if(error){note.textContent=error;return}
  closeModal();save();toast(shot.tab+' balance added to '+s.title)
 }
}
function historyPage(){
 return `<div class="panel"><div class="row"><h2>Saved runs</h2><div class="hl"><button data-go="analytics">Compare strategies</button><button data-action="restoreHistory">Restore history</button><button data-action="backup" title="Download all runs, recorded counts and saved prices">Back up history</button><button class="primary" data-action="new">New session</button></div></div><p>Starting a new run archives the current one with its final prices.</p>
 ${[data.s,...data.history].map((s,i)=>{let r=summarize(s,s.frozen||market.rates,s.frozen?{}:data.pins);return `<div class="strip"><div><b>${esc(i?s.title:currentName())}</b> ${i?'':'<span class="tag">Current</span>'}${bylineHtml(s)}${ScanReview.history(s)}<div class="small">${stamp(r.start)} · ${elapsed(r.ms)} · ${s.frames.length} shots</div>${i?recoveredTabs(s)+AutoPost.delivery(s):''}</div><div class="hl"><b>${fmt(r.rate)} div/h</b><span>${r.paired?sign(r.profit):'—'} div</span>${s.frames.length?`<button class="link" data-report="${i}">Breakdown</button><button data-discord="${i}">Share to Discord</button>`:''}${i&&s.frozen&&s.frames.length?`<button class="link" data-recover="${i-1}">Recover tab</button>`:''}<button data-out="${i}"  ${s.frames.length?'':'disabled'}>CSV</button>${i?`<button class="link warn" data-del="${i-1}">Delete</button>`:'<button class="link" data-go="timeline">Timeline</button>'}</div></div>`}).join('')}</div>`
}
function render(){
 const fragment=page==='strategies'?StrategyUI.fragment():['liquidation','analytics','changelog','history','tabs'].includes(page)?'#'+page:''
 if(location.hash!==fragment)history.replaceState(null,'',location.pathname+location.search+fragment)
 const oldScroll=[...document.querySelectorAll('section:not([hidden]) .table')].map(el=>[el.scrollLeft,el.scrollTop])
 let s=active(),r=summarize(s,prices(),pins()),p=snapshots(s,prices(),pins())
 $('demoBar').hidden=!demo;$('actions').hidden=!!demo||['strategies','analytics','changelog'].includes(page)
 $('prices').textContent=fetching?'Checking prices…':market.checked?(market.source||'Prices')+' · '+stamp(market.checked,false):'Reference prices'
 $('prices').classList.toggle('live',!fetching&&!market.warning&&!!market.checked)
 $('folder').textContent=Companion.badge()
 $('heading').textContent=({session:demo?s.title:displayTitle(),timeline:'Snapshot timeline',tabs:'Stash tabs',liquidation:'Liquidation assistant',history:'History',analytics:'Strategy analytics',strategies:'Farming strategies',changelog:'Changelog'})[page]
 for(let el of document.querySelectorAll('#nav button'))el.classList.toggle('selected',el.dataset.go===page)
 for(let id of ['session','tabs','timeline','history','analytics','strategies','liquidation','changelog'])$(id).hidden=id!==page
 $('guest').hidden=!!scope||demo||page==='strategies'||page==='changelog'
 let status=demo?'Example balances · Reference prices':`<span class="led on">${dirty||busy?'Saving…':esc(cloud)}</span><span>${p.length?'Latest · '+stamp(r.end):'No snapshots yet'}</span>${p.length?'<button class="link" data-action="export">Export CSV</button><button class="link" data-action="new">Finish session</button>':''}`
 if(!demo&&['session','history'].includes(page))status+=' '+Companion.link()+' '+AutoPost.link()
 if(p.length&&page!=='history')status+=' <button class="link" data-discord="active">Share to Discord</button>'
 if(page==='changelog')status='Kambingan Ledger Desktop · Version '+Changelog.latest+' · Release dates in Philippine time'
 if(page==='analytics')status=StrategyAnalytics.priceStatus()
 if(page==='strategies')status='Build a map setup · Choose a route, check its rolls and track your returns.'
 document.title=$('heading').textContent+' · Kambingan Ledger'
 $('status').innerHTML=(!demo&&page==='session'?`<button class="link" data-action="costs" title="Edit session details">${esc(currentName())} · Edit</button><button class="link runIdentity" data-action="costs" title="Edit player name and farming strategy">${esc(byline(s)||"Set player & strategy")}</button>`:'')+status
 let notes=[]
 if(initial?.backupBlocked)notes.push('Could not create the upgrade backup. New saves are blocked. Export history, check disk space and restart before tracking more runs.')
 else if(saveError)notes.push('Changes are unsaved. Check free space and back up your history before closing.')
 if(conflict)notes.push('A newer copy is on disk. Export this window before reopening. <button class="link" data-action="backup">Back up history</button>')
 if(!demo&&market.warning&&!fetching)notes.push(esc(market.warning)+' <button class="link" data-action="prices">Prices</button>')
 if(!demo&&paused)notes.push(esc(paused))
 if(!demo&&skipped)notes.push(`Skipped ${skipped} unmatched or unreadable file(s). Include the full grid and keep tooltips clear. See Stash tabs for supported layouts. <button class="link" data-action="clear">Dismiss</button>`)
 if(!demo&&s.frames.some(f=>f.grid&&!f.complete))notes.push('Partial grid scans · Unidentified cells are excluded. Unseen balances are carried forward. Check Timeline before finishing.')
 if(!demo&&lastScan&&page==='session')notes.push(esc(lastScan)+' <button class="link" data-action="clear">Dismiss</button>')
 if(!demo&&r.untimed)notes.push('Screenshots share a timestamp. Div/hour needs elapsed time. <button class="link" data-action="elapsed">Set elapsed minutes</button>')
 else if(!demo&&s.frames.some(f=>f.approx))notes.push('~ marks approximate times. You can edit them in Timeline.')
 if(!demo&&r.rows.some(x=>(x.first||x.last)&&(x.thin||x.source.startsWith('Reference')))&&!market.warning)notes.push('Some items use thin-market or reference prices. Check the item table.')
 $('alert').innerHTML=notes.join('<br>');$('alert').hidden=!notes.length
 $('review').innerHTML=pending.length&&!demo?`<div class="notice">${pending.length} pending · ${esc(pending[0].reason)}. Excluded until confirmed. <button data-action="review">Review now</button></div>`:''
 if(!demo&&['session','timeline'].includes(page))$('review').innerHTML+=ScanReview.panel(s)
 if(page==='session')$('session').innerHTML=(demo?'':AutoPost.recent()+Companion.tip(r))+dashboard(s,r,p)
 if(page==='tabs')$('tabs').innerHTML=tabsPage(r)
 MarketAlerts.banner()
 if(page==='changelog')Changelog.display()
 if(page==='strategies')StrategyUI.display()
 if(page==='liquidation')Liquidation.display(s,r)
 if(page==='history')$('history').innerHTML=historyPage()
 if(page==='analytics')StrategyAnalytics.display()
 else StrategyAnalytics.exitExample()
 if(page==='timeline'){
  const groups=checkpoints(p)
  $('timeline').innerHTML=p.length?`<div class="panel">${chart(groups)}</div><div class="panel"><div class="row"><h2>${groups.length} checkpoints · ${p.length} screenshots</h2>${demo?'':'<button data-action="batch">Batch snapshot</button>'}</div><p class="small">Tabs captured together share one point. Intervals compare matching priced stacks with each tab’s previous scan. Different intervals have no combined hourly rate. Times are local.</p>${pointTable(groups)}</div>`:startHere()
 }
 document.querySelectorAll('section:not([hidden]) .table').forEach((el,i)=>{if(oldScroll[i])el.scrollTo(...oldScroll[i])})
}
function backupHistory(){
 if(!loaded)return toast('Wait for Ledger to finish opening.')
 const {s,history,pins,revision}=data
 const body=JSON.stringify({format:'kambingan-ledger-v1',revision,s,history,pins})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([body],{type:'application/json'}))
 a.download='Kambingan-History-'+new Date().toISOString().slice(0,10)+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function download(s){
 if(!s.frames.length)return toast('No snapshots to export yet.')
 const r=summarize(s,s.frozen||market.rates,s.frozen?{}:data.pins)
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csvText(s,r)],{type:'text/csv;charset=utf-8'}));a.download='KambinganLedger-'+new Date(r.start).toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('farmChoices').innerHTML=Object.values(STRATEGY_NAMES).map(name=>`<option value="${esc(name)}"></option>`).join('')
function byline(s){return [s.playerName,strategyLabel(s)].filter(Boolean).join(' · ')}
function bylineHtml(s){return byline(s)?`<div class="small runIdentity">${esc(byline(s))}</div>`:''}
function strategyInput(id,label='Farming strategy'){
 return `<label>${label}<input id="${id}" maxlength="72" list="farmChoices" autocomplete="off" placeholder="Choose or type a strategy"></label>`
}
function runFields(prefix,hint){
 return `<div class="two padtop runFields">
  <label>Player name<input id="${prefix}Player" maxlength="40" autocomplete="off" spellcheck="false" placeholder="In-game name or alias"></label>
  ${strategyInput(prefix+'Strategy')}
 </div><div class="small runHelp">${hint}</div>`
}
function bindRunFields(prefix,s){
 const player=$(prefix+'Player'),strategy=$(prefix+'Strategy')
 player.value=s.playerName||''
 strategy.value=strategyLabel(s)
 return {inputs:[player,strategy],apply:target=>setRunLabels(target,player.value,strategy.value)}
}
function costs(){
 let s=data.s
 show('Edit session',`<label>Dashboard heading on this device<input id="dashName" maxlength="55" value="${esc(displayTitle())}"></label><label>Session name<input id="title" maxlength="100" value="${esc(currentName())}"></label>${runFields('edit','Both are optional. Choose what appears in Discord settings. Your player name carries over to new sessions. The strategy applies to this run.')}<div class="two padtop"><label>Outside costs in div<input id="spend" type="number" min="0" step="any" value="${s.costs}"></label><label>Other adjustment in div<input id="adj" type="number" step="any" value="${s.adjust}"></label></div><label class="padtop">Maps completed (optional)<input id="maps" type="number" min="0" value="${s.maps}"></label><p class="sep">Deduct tablets, waystones and other costs only if they came from outside your tracked tabs. Enter a negative adjustment to remove a gift or an unrelated deposit.</p><div class="btnrow"><button id="apply" class="primary">Save session</button></div>`)
 const labels=bindRunFields('edit',s)
 $('apply').onclick=()=>{
  let title=$('title').value.trim(),maps=$('maps').valueAsNumber,costs=$('spend').valueAsNumber,adjust=$('adj').valueAsNumber
  if(!title||!Number.isInteger(maps)||maps<0||maps>1e8||!(costs>=0&&costs<=1e12&&Math.abs(adjust)<=1e12))return alert('Enter a name and valid amounts.')
  device.heading=$('dashName').value.trim();persist()
  labels.apply(s)
  Object.assign(s,{title,maps,costs,adjust});closeModal();save()
 }
}
function newSession(route=null){
 if(pending.length||jobs.length||running)return toast('Finish the pending screenshots first.')
 const old=data.s,archive=!!(old.frames.length||old.costs||old.adjust||old.maps)
 show(route?'Track '+route.name:archive?'Finish session':'Start a new session',`
  ${archive?`<h3>Finishing · ${esc(currentName())}</h3>
   ${ScanReview.panel(old,true)}
   ${scanCoverage(old)}
   ${runFields('finish','Check the details for this report. Both fields are optional. Only your player name carries over to the next run.')}
   ${AutoPost.finishNote(old)}
   <h3 class="sep">Next session</h3>`:''}
  <p>${archive?'Your current timeline will be saved in History. ':''}Your next screenshot of each tab sets its new baseline.</p>
  <label>Next session name<input id="title" maxlength="100" value="${route?esc(route.name):'Session '+(data.history.length+(archive?2:1))}"></label>
  ${archive?strategyInput('nextStrategy','Next farming strategy (optional)'):runFields('next','Both fields are optional. Your player name carries over to new sessions. Choose what appears in Discord settings.')}
  ${archive?'<div id="finishPriceStatus" class="small padtop" role="status" aria-live="polite">Finishing checks prices first. History and Discord will use the same rates.</div>':''}
  <div class="btnrow">${archive?'<button id="useSavedPrices" hidden>Finish with saved prices</button>':''}<button id="apply" class="primary">${archive?'Finish &amp; start fresh':'Start fresh'}</button></div>`)
 const labels=archive?bindRunFields('finish',old):bindRunFields('next',{playerName:old.playerName,strategy:route?.id})
 if(archive)$('nextStrategy').value=route?.name||''
 if(archive&&$('finishDiscord'))$('finishDiscord').onclick=()=>{
  if($('apply').disabled)return
  const draft=['finishPlayer','finishStrategy','title','nextStrategy'].map(id=>[id,$(id).value])
  AutoPost.open(()=>{
   if(data.s!==old||running||pending.length||jobs.length)return
   newSession(route)
   for(const [id,value] of draft)if($(id))$(id).value=value
  })
 }
 const button=$('apply'),status=$('finishPriceStatus'),fallback=$('useSavedPrices')
 let saved=null
 const accepted=()=>{
  if(!ScanReview.count(old)||$('asEstimate')?.checked)return true
  $('asEstimate')?.focus();toast('Review the pending counts or choose Finish as an estimate.');return false
 }
 const activeDialog=()=>$('modal').open&&$('apply')===button&&data.s===old
 async function commit(snapshot){
  if(!activeDialog())return
  if(!accepted()){button.disabled=false;button.textContent='Retry price check';return}
  button.disabled=true
  const waiting=await Companion.queued()
  if(!activeDialog())return
  if(waiting||pending.length||jobs.length||running){
   closeModal();toast('A screenshot arrived. Finish reviewing it before ending this run.');return
  }
  if(!accepted()){button.disabled=false;button.textContent='Retry price check';return}
  if(archive){
   SessionPause.finish(old)
   labels.apply(old)
   Object.assign(old,snapshot)
   data.history.unshift(old);AutoPost.queue(old)
  }
  lastScan='';filterTab='';data.s=session();data.s.title=$('title').value.trim()||data.s.title
  if(archive)setRunLabels(data.s,old.playerName,$('nextStrategy').value)
  else labels.apply(data.s)
  closeModal();page='session';save()
  if(archive)await sync()
 }
 if(!archive){button.onclick=()=>commit();return}
 fallback.onclick=()=>{if(saved&&!button.disabled)return commit(saved)}
 button.onclick=async()=>{
  if(button.disabled||!activeDialog()||!accepted())return
  saved=null;fallback.hidden=true;button.disabled=true
  button.textContent='Checking prices…'
  status.textContent='Checking the latest available prices before saving. Close to cancel.'
  const received=await refresh()
  // Closing the dialog or opening another one while waiting cancels the finish.
  if(!activeDialog())return
  const snapshot=closingPrices(old,market,data.pins,received)
  if(!snapshot.priceFallback)return commit(snapshot)
  saved=snapshot
  const last=saved.priceCheckedAt?'Last currency check · '+stamp(saved.priceCheckedAt)+'.':'Only reference prices may be available.'
  status.textContent='Some prices could not be verified. '+last+' Retry or finish with the available rates. Discord will flag saved prices.'
  button.disabled=false;button.textContent='Retry price check'
  fallback.hidden=false
 }
}

function localTime(t){return new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,23)}
function uniqueName(s){return s.trim()&&!['__proto__','constructor','prototype'].includes(s)&&!!slug(s)&&!['constructor','prototype'].includes(slug(s))}
function timeBox(t){return `<label>Capture time on this device<input type="datetime-local" step="0.001" id="when" value="${localTime(t)}"></label>`}
function slotHtml(row,i,del){
 return `<div class="slotRow ${row.ok?'':'alert'}"><span>${esc(row.name)}<small>${row.ok?'':'Verify · '}${fmt(price(row.name,market.rates,data.pins).div,6)} div</small></span>${row.img?`<img alt="Number crop" src="${row.img}">`:'<span></span>'}<input id="qty${i}" type="number" aria-label="${esc(row.name)} count" min="0" max="99999999" step="1" placeholder="Check" value="${esc(row.value)}">${del?`<button class="ico" data-x="${i}" aria-label="Remove slot">×</button>`:'<span></span>'}</div>`
}
function collect(rows){
 let q={}
 for(let [i,x] of rows.entries()){
  let el=$('qty'+i)
  if(!/^[0-9]{1,8}$/.test(el.value)){el.focus();alert('Check '+x.name+'. Use 0 only for a confirmed empty slot, or remove the unreadable count.');return}
  q[x.name]=Number(el.value)
 }
 if(!rows.length){alert('Keep at least one counted slot.');return}
 return q
}
function commitShot(name,t,q,via,old=null,approx=false,automatic=false,meta={},scan={}){
 if(!name||["constructor","__proto__","prototype"].includes(name)||!Number.isFinite(t)||t<0){alert('Please enter the capture time and tab name.');return false}
 let tab=data.s.frames.find(f=>f.tab.toLowerCase()===name.toLowerCase())?.tab||name
 const equal=data.s.frames.find(f=>f.tab===tab&&f.t===t&&f.id!==old?.id)
 if(equal&&(!old||t!==old.t)){
  const identical=data.s.frames.some(f=>f.tab===tab&&f.t===t&&Object.keys(f.q).length===Object.keys(q).length&&Object.entries(q).every(([k,v])=>f.q[k]===v))
  if(identical||!automatic){toast(identical?'Already counted this screenshot.':'A snapshot already exists at this time. Use Timeline to correct it.');return false}
  approx=true
 }
 if(old)Object.assign(old,{t,q,tab,approx,...meta})
 else{
  const frame={id:id(),t,tab,q,via,approx,...meta}
  data.s.frames.push(frame)
  if(automatic||frame.grid)ScanReview.record(data.s,frame,scan)
 }
 save();toast(tab+' · '+stamp(t,false)+' saved');return true
}
function review(item){
 if(item.grid)return GridImport.review(item)
 const {tab,t,via,reason,old}=item
 let rows=item.rows.slice()
 const remove=()=>{pending=pending.filter(x=>x!==item);render()}
 show((old?'Edit snapshot · ':'Check counts · ')+tab,`<p>${esc(reason||'Compare your counts with the original screenshot.')} Remove a hidden slot to leave its balance unchanged. Enter zero only if the slot is empty.</p>
 <label>Tab name<input id="tabname" maxlength="100" value="${esc(tab)}"></label>${timeBox(t)}<div class="slotlist padtop" id="slots"></div>
 <div class="btnrow"><button id="discard" class="warn">${old?'Delete snapshot':'Skip file'}</button><button id="apply" class="primary">Save counts</button></div>`)
 const redraw=()=>{
  $('slots').innerHTML=rows.map((x,i)=>slotHtml(x,i,true)).join('')
  rows.forEach((x,i)=>$('qty'+i).oninput=e=>x.value=e.target.value)
  $('slots').querySelectorAll('button').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.x,1);redraw()})
 }
 redraw()
 $('discard').onclick=()=>{
  if(old){if(!confirm('Remove this snapshot and recalculate the session?'))return;data.s.frames=data.s.frames.filter(f=>f!==old);ScanReview.forget(data.s,old);save()}
  remove();closeModal()
 }
 $('apply').onclick=()=>{
  const q=collect(rows),time=Date.parse($('when').value)
  if(!q)return
  if(commitShot($('tabname').value.trim(),time,q,via,old,!!(old?.approx&&time===t))){remove();closeModal()}
 }
}
function edit(fid){
 let f=data.s.frames.find(f=>f.id===fid);if(!f)return
 if(f.grid)return GridImport.edit(f)
 review({old:f,tab:f.tab,t:f.t,via:f.via,rows:Object.entries(f.q).map(([name,value])=>({name,value,ok:true}))})
}
function createCanvas(w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h;return c
}
async function decode(file){
 if(file.size>60000000)throw Error('File too large.')
 const img=await createImageBitmap(file)
 try{
 if(img.width*img.height>42000000||img.width>16384||img.height>16384)throw Error('Image too large.')
 const c=createCanvas(img.width,img.height);c.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0)
 return c
 }finally{img.close()}
}
const pixels=(c,r)=>c.getContext('2d').getImageData(...r)
function match(c){return CustomMatch.find(c,device.tabs,pixels)}
// Use identical routing for F8, folders, paste, single and batch uploads.
// A saved marker alone must never override a positively identified grid.
function identifyStash(c){
 const pic=pixels(c,[0,0,c.width,c.height])
 const fixed=FixedTabs.scan(pic)||CurrencyScanner.scan(pic)
 if(fixed)return fixed
 const grid=GridImport.scan(pic,c)
 if(grid)return {grid}
 const custom=match(c)
 return custom?{custom,canvas:c}:null
}
function acceptCustom({custom:tab,canvas:c},job){
 const prev=ordered(data.s).filter(x=>x.tab===tab.name&&x.t<=job.t).at(-1)
 if(prev?.t===job.t||pending.some(p=>p.tab===tab.name&&p.t===job.t)){
  if(job.via==='Import')toast('Already counted this file.')
  return 'duplicate'
 }
 const rows=tab.slots.map(x=>scanSlot(c,x.name,x.r,x.ref))
 const q=Object.fromEntries(rows.map(x=>[x.name,+x.value]))
 let reason=tab.scaled?'The image size changed. Check the layout and counts.':assess(prev,rows,market.rates,data.pins)
 if(!reason&&pending.some(p=>p.tab===tab.name))reason='Check the previous screenshot first'
 if(!reason&&prev&&job.t-prev.t>4*3600000)reason='Long break since last screenshot'
 if(!reason){
  if(job.via==='Companion'&&Companion.duplicate(data.s,tab.name,q,job.t))return 'duplicate'
  return commitShot(tab.name,job.t,q,job.via,null,!!job.approx)?'saved':'duplicate'
 }
 const item={tab:tab.name,t:job.t,rows,reason,via:job.via,approx:job.approx}
 pending.push(item)
 if(job.via==='Import')review(item)
 return 'review'
}
function scanSlot(c,name,r,ref){
 const d=pixels(c,r),[x,y,w,h]=r,m=createCanvas(w,h)
 m.getContext('2d').putImageData(d,0,0)
 let result=Digits.read(d)
 const margin=Math.ceil(h*.75),left=Math.max(0,x-margin)
 let extra=Digits.read(pixels(c,[left,y,Math.min(c.width,x+w+margin)-left,h]))
 if(extra.value.length>result.value.length&&extra.value!==result.value)result.ok=false
 const sig=Digits.signature(d)
 if(ref?.sig&&Digits.distance(sig,ref.sig)<.5)result={ok:true,value:String(ref.value)}
 return {r,name,...result,img:m.toDataURL('image/png'),sig}
}
function mapLayout(c,job){
 let prev=job.replace,marker=null,rows=[],drag=null,marking=true
 const w=c.width,h=c.height
 show('Set up a fixed-slot tab',`<div class="cols"><div><div class="row"><strong id="hint">Select the tab marker</strong><label class="inline">Zoom <input type="range" min="55" max="550" value="150" step="5" id="zoom" style="max-width:135px"></label></div>
 <div class="canvas" id="window"><canvas id="board" width="${w}" height="${h}"></canvas></div>
 <small>${w} × ${h} · Zoom and scroll to fit. Drag around a distinctive, permanent part of this tab, such as its selected header or a fixed symbol. Keep changing counts and tooltips outside the marker.</small></div>
 <div><label>Stash tab name<input id="tabname" maxlength="85" placeholder="Currency" value="${esc(prev?.name||(!device.tabs.length?'Currency':''))}"></label>
 <div class="row padtop"><span id="markState" class="gold">Waiting for marker</span><button id="remark" class="link">Redraw marker</button></div>
 <label class="padtop">Item to mark<input list="names" id="item" maxlength="120" placeholder="Search item names" value="Divine Orb"></label>
 <p class="small">Type the item name, then drag over the digits only. Leave room for more digits on either side and 2–3 pixels above and below. Keep icons outside. Repeat for each slot.</p>
 <div id="slots" class="slotlist"></div><div class="padtop">${timeBox(job.t)}</div>
 <label class="inline padtop"><input type="checkbox" id="baseline" ${job.mode==='layout'?'':'checked'}>Record these counts in this session</label>
 <div class="btnrow"><button id="apply" class="primary">Save layout</button></div></div></div>`,true)
 const board=$('board'),ctx=board.getContext('2d')
 function renderBoard(temp){
  let weight=Math.max(1,board.width/Math.max(1,board.getBoundingClientRect().width))
  ctx.drawImage(c,0,0)
  function box(r,color){ctx.fillStyle=color+'22';ctx.fillRect(...r);ctx.strokeStyle=color;ctx.lineWidth=weight*1.5;ctx.strokeRect(...r)}
  if(marker)box(marker.r,'#f9c97b')
  for(let x of rows)box(x.r,'#71edc0')
  if(temp)box(temp,'#ffffff')
 }
 function redraw(){
  $('slots').innerHTML=rows.map((x,i)=>slotHtml(x,i,true)).join('')
  rows.forEach((x,i)=>$('qty'+i).oninput=e=>x.value=e.target.value)
  $('slots').querySelectorAll('button').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.x,1);redraw()})
  $('markState').textContent=marker?'Marker set · '+rows.length+' slots':'Waiting for marker'
  $('hint').textContent=marking?'Drag over a unique marker':'Drag over the stack number'
  renderBoard()
 }
 $('remark').onclick=()=>{marking=true;redraw()}
 $('zoom').oninput=()=>{board.style.width=$('zoom').value+'%';renderBoard()};$('zoom').oninput()
 const pos=e=>{let b=board.getBoundingClientRect();return [Math.min(w,Math.max(0,Math.round((e.clientX-b.left)*w/b.width))),Math.min(h,Math.max(0,Math.round((e.clientY-b.top)*h/b.height)))]}
 const box=e=>{const [x,y]=pos(e);return [Math.min(x,drag[0]),Math.min(y,drag[1]),Math.abs(x-drag[0]),Math.abs(y-drag[1])]}
 board.onpointerdown=e=>{if(e.button!==0)return;drag=pos(e);board.setPointerCapture(e.pointerId)}
 board.onpointermove=e=>{if(drag)renderBoard(box(e))}
 board.onpointercancel=()=>{drag=null;redraw()}
 board.onpointerup=e=>{
  if(!drag)return
  let r=box(e);drag=null;renderBoard()
  if(r[2]<5||r[3]<6)return
  if(marking){
   if(r[2]*r[3]>400000||r[2]<16||r[3]<10)return alert('Draw a smaller marker around one detailed fixed icon or selected tab name, at least 16 by 10 pixels.')
   let sig=Digits.signature(pixels(c,r))
   if(!CustomMatch.detailed(sig))return alert('This marker is too plain. Try a more detailed part of this tab.')
   marker={sig,r};marking=false
  }else{
   let n=$('item').value.trim(),k=slug(n)
   if(!uniqueName(n)||rows.some(x=>slug(x.name)===k)){alert('Choose a different item name for this slot.');$('item').focus();return}
   if(r[2]*r[3]>80000||r[3]>160)return alert('Drag just around the count, leaving a small margin.')
   let name=Object.hasOwn(aliases,k)?aliases[k]:n
   rows.push(scanSlot(c,name,r));$('item').value='';$('item').focus({preventScroll:true})
  }
  redraw();$('slots').scrollTop=$('slots').scrollHeight
 }
 $('apply').onclick=()=>{
  let name=$('tabname').value.trim(),time=Date.parse($('when').value)
  if(!name||!marker||!rows.length)return alert('Enter a tab name, mark a tab identifier and select at least one stack.')
  if(['constructor','__proto__','prototype'].includes(name))return alert('Please pick a different name.')
  if(device.tabs.some(a=>a!==prev&&a.name.toLowerCase()===name.toLowerCase()))return alert('That layout name already exists. Choose Remap in Stash tabs.')
  if(device.tabs.some(a=>a!==prev&&a.w===w&&a.h===h&&Digits.distance(a.marker.sig,Digits.signature(pixels(c,a.marker.r)))<12))return alert('This image also matches another layout. Remap its marker to something unique to that tab first.')
  const q=collect(rows);if(!q)return
  if($('baseline').checked&&!commitShot(name,time,q,'Import'))return
  let mapped={name,w,h,marker,slots:rows.map(x=>({name:x.name,r:x.r,ref:{sig:x.sig,value:q[x.name]}}))}
  device.tabs=device.tabs.filter(t=>t!==prev);device.tabs.push(mapped);persist();closeModal();render()
 }
}
// Use the built-in tab before any old local recipe. Never ask for a marker
// during a normal import. Hidden stacks are omitted, never zeroed.
function acceptCurrency(found,job){
 const tab=found.tab||'Currency',key=slug(tab),prior=ordered(data.s).filter(f=>slug(f.tab)===key&&f.t<=job.t)
 const {q,unreadable,unknown=[],full=true}=found
 const known=Object.assign({},...prior.map(f=>f.q))
 if(job.via==='Import'&&!job.approx&&ScanReview.count(data.s)){
  const atTime=data.s.frames.filter(f=>f.tab===tab&&(f.capturedAt??f.t)===job.t)
  if(atTime.length===1&&ScanReview.repair(data.s,atTime[0],found,job.t)){
   lastScan='Rechecked '+tab+' at its original time.'
   save();toast(lastScan);return 'saved'
  }
 }
 // Reimport an original Fragments or Delirium image after a partial
 // scan. Match the stored file time, even for a time-adjusted batch.
 if(['Fragments','Delirium'].includes(tab)&&job.via==='Import'&&!job.approx&&found.tab){
  const matches=data.s.frames.filter(f=>slug(f.tab)===key&&(f.capturedAt??f.t)===job.t)
  if(matches.length===1){
   const frame=matches[0],entries=Object.entries(q)
   const shared=entries.filter(([name])=>Object.hasOwn(frame.q,name))
   if(shared.length>=Math.ceil(FixedTabs.counts[tab]*.5)&&shared.every(([name,n])=>frame.q[name]===n)){
    const added=entries.filter(([name])=>!Object.hasOwn(frame.q,name))
    if(!added.length){toast('Already counted this screenshot.');return}
    for(const [name,n] of added)frame.q[name]=n
    ScanReview.filled(data.s,frame,added.map(([name])=>name))
    lastScan=tab+' · Filled missing counts in the original snapshot · '+added.map(([name,n])=>name+' × '+n).join(', ')+'. Original time kept.'
    if(unreadable.length)lastScan+=' Still unreadable · '+unreadable.join(', ')+'. Earlier balances kept.'
    save();toast('Updated '+tab+' snapshot');return unreadable.length?'review':'saved'
   }
   if(frame.t===job.t){
    lastScan=tab+' · Counts differ at this time. Review the saved snapshot in Timeline before importing again.'
    toast(lastScan);return 'review'
   }
  }
 }
 // Re-reading a pre-key Currency upload can fill its missing balance.
 // Match the original file time and every other count. Never replace an
 // existing key count or manufacture another checkpoint for the same file.
 if(key==='currency'&&job.via==='Import'&&!job.approx&&full&&!found.detail&&
    !unreadable.length&&!unknown.length&&Object.hasOwn(q,'Cryptic Key')&&Object.keys(q).length>=17){
  const original=data.s.frames.filter(f=>slug(f.tab)===key&&(f.capturedAt??f.t)===job.t)
  if(original.length===1){
   const f=original[0],without=Object.entries(q).filter(([name])=>name!=='Cryptic Key')
   if(Object.keys(f.q).length===Object.keys(q).length&&Object.entries(q).every(([name,n])=>f.q[name]===n)){
    toast('Already counted this screenshot.');return
   }
   if(without.length===Object.keys(f.q).length&&without.every(([name,n])=>f.q[name]===n)){
    f.q['Cryptic Key']=q['Cryptic Key']
    ScanReview.filled(data.s,f,['Cryptic Key'])
    lastScan='Currency · Added Cryptic Key × '+q['Cryptic Key']+' to the matching snapshot. Its original time was kept.'
    save();toast('Updated Cryptic Key count');return 'saved'
   }
  }
 }
 if(found.detail&&prior.length&&Object.keys(prior.at(-1).q).length>CurrencyScanner.looseNames.length&&
    Object.entries(q).every(([name,n])=>known[name]===n)&&!unknown.length&&!unreadable.length){
  lastScan='Flexible slots match the last full tab. No extra snapshot or time added.'
  toast(lastScan)
  return
 }
 if(!commitShot(tab,job.t,q,job.via,null,job.approx,true,{},found))return
 const fid=data.s.frames.at(-1).id
 const warnings=(data.s.scanIssues||[]).filter(x=>x.id===fid&&x.before!=null).map(x=>x.name+' '+x.before+' → '+q[x.name])
 const count=Object.keys(q).length
 const occupied=Object.values(q).filter(Boolean).length
 const lines=[(found.detail?'Currency detail':tab)+' · '+occupied+' stacks in '+count+' slots read automatically']
 if(!prior.length&&!found.detail)lines.push('Opening balance · Scan this tab again to measure profit.')
 if(unreadable.length)lines.push('Could not read '+unreadable.join(', ')+'. Earlier balances kept.')
 if(!full)lines.push('Flexible rows were cropped and left out.')
 else if(unknown.length)lines.push('Unidentified flexible '+(unknown.length>1?'slots ':'slot ')+unknown.map(u=>'row '+u.row+', column '+u.col+(u.count?' (×'+u.count+')':'')).join(' / ')+'. Excluded from the scan.')
 if(warnings.length)lines.push('Verify in Timeline · '+warnings.join(', '))
 lastScan=lines.join(' · ')
 toast(tab+' · '+occupied+' stacks saved')
 return warnings.length||unreadable.length||unknown.length||!full?'review':'saved'
}
function compareLatest(s,points){
 const last=points.at(-1)
 if(!last)return ''
 const frames=points.filter(f=>f.tab===last.tab).slice(-2)
 if(frames.length<2)return ''
 const result=summarize({...s,frames,costs:0,adjust:0},prices(),pins())
 const matched=result.rows.filter(x=>x.n===2)
 const changed=matched.filter(x=>x.delta).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value))
 const before=matched.reduce((a,r)=>a+(r.div||0)*r.first,0)
 const after=matched.reduce((a,r)=>a+(r.div||0)*r.last,0)
 const labels=matched.filter(x=>x.div!=null)
 return `<div class="panel"><div class="row"><h2>Latest changes · ${esc(last.tab)}</h2><b class="${tone(last.interval)}">${labels.length?fmt(before)+' → '+fmt(after)+' div':'No matching prices'}</b></div>
 <p class="small">${matched.length} shared balances · ${changed.length} changed · ${labels.length} priced at the same rates${result.unpaired?' · '+result.unpaired+' unmatched':''}. Transfers and purchases also affect this change.</p>
 ${changed.length?`<div class="table"><table><thead><tr><th>Item</th><th>Previous</th><th>Latest</th><th>Change</th><th>Div each</th><th>Δ div</th></tr></thead><tbody>${changed.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td>${fmt(x.first)}</td><td>${fmt(x.last)}</td><td class="${tone(x.delta)}">${sign(x.delta)}</td><td>${fmt(x.div,7)}</td><td class="${tone(x.value)}">${sign(x.value,5)}</td></tr>`).join('')}</tbody></table></div>`:''}</div>`
}
function adjustInterval(){
 const frames=ordered(data.s)
 const i=frames.findIndex((f,i)=>frames.slice(0,i).some(g=>g.tab===f.tab&&f.t===g.t))
 if(i<1)return
 const last=frames[i],first=frames.slice(0,i).find(f=>f.tab===last.tab&&f.t===last.t)
 show('Time between screenshots',`<p>These two ${esc(last.tab)} screenshots arrived together. The second will keep its receipt time. The tracker will move the first back by the time you enter.</p><label>Elapsed minutes<input type="number" id="minutes" min="0" step="any" placeholder="Minutes"></label><div class="btnrow"><button class="primary" id="apply">Calculate div/hour</button></div>`)
 $('apply').onclick=()=>{
  const delta=Math.round($('minutes').valueAsNumber*60000)
  if(!Number.isFinite(delta)||delta<=0||delta>first.t)return alert('Enter the elapsed time in minutes.')
  first.t-=delta;first.approx=true;save();closeModal()
 }
}

function enqueue(list,via='Import',mode='',replace=null,paste=false){
 demo=null
 const files=[...list].filter(x=>/^image\/(png|webp|jpeg)$/.test(x.type)||/\.(png|jpe?g|webp)$/i.test(x.name)).sort((a,b)=>a.lastModified-b.lastModified)
 if(!files.length)return toast('Use a PNG, JPEG or WebP screenshot.')
 if(via==='Import'&&!mode&&files.length>1)return Batch.open(files,paste)
 const receipt=Date.now()
 for(const file of files)jobs.push({file,t:paste?receipt:file.lastModified||receipt,via,mode,replace,approx:paste||!file.lastModified})
 if(via==='Import')page='session'
 pump()
}
async function pump(){
 if(running||$('modal').open||!jobs.length)return
 running=true
 let job=jobs.shift()
 try{
  let c=await decode(job.file)
  if($('modal').open){jobs.unshift(job);return}
  if(job.mode==='layout'){mapLayout(c,job);return}
  const found=identifyStash(c)
  if(found?.grid){GridImport.accept(found.grid,job);return}
  if(found?.custom){acceptCustom(found,job);return}
  if(found){acceptCurrency(found,job);return}
  skipped++
  if(job.via==='Import')toast('No match. Include the full stash grid and keep tooltips clear.')
 }catch(e){skipped++;if(job.via==='Import')toast('Could not process this file. Use a full-resolution PNG.')}
 finally{running=false;render();if(jobs.length&&!$('modal').open)setTimeout(pump,25)}
}
let fileMode='',replaceLayout
function pick(mode='',layout=null){fileMode=mode;replaceLayout=layout;$('files').multiple=mode!=='layout';$('files').click()}
$('files').onchange=e=>{enqueue(e.target.files,'Import',fileMode,replaceLayout);e.target.value=''}
document.addEventListener('paste',e=>{if((!$('modal').open||Batch.opened)&&e.clipboardData.files.length){e.preventDefault();if(Batch.opened)Batch.add(e.clipboardData.files,true);else enqueue(e.clipboardData.files,'Import','',null,true)}})
document.addEventListener('dragover',e=>{e.preventDefault();if(!$('modal').open)document.body.classList.add('drag')})
document.addEventListener('dragleave',()=>document.body.classList.remove('drag'))
document.addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drag');if(Batch.opened)Batch.add(e.dataTransfer.files);else if(!$('modal').open)enqueue(e.dataTransfer.files)})

$('folder').onclick=Companion.open
function help(){
 show('Using the desktop ledger',`<div id="helptext"><h3>On this PC</h3>
 <p>Choose History → Restore history to import a Kambingan JSON file. Back up history saves a separate copy of your current and archived runs. Keep this private. Restore history also lists automatic copies saved before upgrades and history replacements.</p>
 <p>Open a stash tab in windowed or borderless PoE 2. Move the cursor away from items and press <kbd>F8</kbd> once for each tab. Keep the ledger open, with dialogs closed. The tray icon lets you pause F8, reopen the window or exit.</p>
 <p>Capture includes anything visible over the game. Screenshots stay in memory while the app reads them. To teach a custom layout, import a screenshot or paste one with Ctrl + V. After setup, F8 can recognize the saved marker. Confirm counts if the image size changes.</p>
 <h3>Timing and profit</h3><p>The clock runs from the first to the latest screenshot, including breaks. Use Pause timer and Resume timer to also see the active rate after another scan. Files use their last modified time. Pasted screenshots use paste time. Use Timeline to correct a timestamp or count. Use Finish session before a break. There is no running timer between shots.</p>
 <p>Each item starts at its first visible count, even if added midway. Recheck all tabs at the start and end. Unseen slots keep their last known count. Each net quantity change is valued once at its latest quote. Check highlighted changes and thin markets in the item table. Missing prices are excluded. A short interval can exaggerate the hourly rate.</p>
 <p>Net profit equals stash change plus adjustments minus outside costs. Moving currency to an untracked tab or trading it for an untracked item can look like a loss. Record outside expenses only once. The latest interval covers the tabs in the latest checkpoint before outside costs.</p>
 <h3>Batch snapshots</h3><p>Choose Batch snapshot or import multiple screenshots. Add one per tab and save a shared checkpoint. Repeat at the end of the run. Use Import separately for captures from different times. Your folder continues to import each screenshot at its file time.</p>
 <h3>Reports and sales</h3><p>Profit breakdown shows the net movement of each item across tabs. Consistent div/h excludes positive net gains from items priced at ${JACKPOT_DIV} div or more per unit. Analytics compares each strategy at current or saved prices. Liquidation estimates the value of selected items after a discount. You handle the trades in game.</p>
 <p>Choose <b>Set player &amp; strategy</b> in Session to add a player name and choose or type a farming strategy. Check these labels before finishing a run.</p>
 <h3>Local strategy reviews</h3><p>Open Strategies → Local AI to set up Ollama on this PC. Enable reviews to compare the guide with public passages after each Community check. Keep the dashboard open or minimized. Compare any proposed change against your actual net Div/h before buying supplies.</p>
 <h3>Community updates</h3><p>Open Strategies → Community to check now, choose 12 or 24 hours, or pause automatic checks. The tray downloads public guides. The dashboard applies validated updates and shows source status. Cached records remain available offline.</p>
 <h3>Updates and support</h3><p>Open <button class="link" data-action="updates">Desktop updates</button> for optional GitHub release and guide checks. The <button class="link" data-action="bugReport">bug report</button> uses preset choices. Review it before copying it to Discord. No support report is sent automatically.</p>
 <h3>Privacy</h3><p>Scans and settings are saved in %LOCALAPPDATA%&#92;Kambingan Ledger on this Windows account. Your history stays on this PC. Market checks contact public price sources. Discord reports are optional and send only the fields you choose. The webhook is protected by Windows and excluded from backups.</p>
 <p><a href="https://poe2economy.com/developers/" target="_blank" rel="noreferrer">Price data from POE 2 Economy</a> · <a href="https://www.pathofexile.com/developer/docs" target="_blank" rel="noreferrer">GGG developer guidelines</a></p></div>`)
}
$('help').onclick=()=>Guide.open()
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b||b.disabled)return
 const d=b.dataset
 if(d.go){page=d.go;if(page==='history')AutoPost.refresh();if(['tabs','history','strategies','analytics','changelog'].includes(page))demo=null;render();if(page==='analytics')refresh();return}
 if(d.estimate)return GuideForecast.action(d.estimate,b)
 if(d.analytics)return StrategyAnalytics.action(d.analytics,b)
 if(d.itemsTab!==undefined){
  filterTab=d.itemsTab;page='session';render()
  $('itemDetail')?.scrollIntoView?.({block:'start'})
  return
 }
 if(d.pin){override(d.pin);return}
 if(d.report){Reports.open(d.report);return}
 if(d.retryReport){AutoPost.retry(d.retryReport,b);return}
 if(d.discord){Reports.open(d.discord,true);return}
 if(d.checkpoint){Reports.inspect(d.checkpoint);return}
 if(d.edit){edit(d.edit);return}
 if(d.recover!==undefined)return recoverTab(data.history[+d.recover])
 if(d.out){download([data.s,...data.history][+d.out]);return}
 if(d.del&&confirm('Permanently delete this archived session?')){data.history.splice(+d.del,1);save();return}
 if(d.remove&&confirm('Forget this layout? Recorded snapshots will stay in your ledger.')){device.tabs.splice(+d.remove,1);persist();render();return}
 if(d.redraw){pick('layout',device.tabs[+d.redraw]);return}
 switch(d.action){
 case 'verifyScans':ScanReview.open();break
 case 'updates':DesktopUpdates.dialog();break
 case 'skipRelease':DesktopUpdates.dismiss(true);break
 case 'deferRelease':DesktopUpdates.dismiss(false);break
 case 'bugReport':BugReport.open();break
 case 'demo':demo=demo?null:demoSession();page='session';render();break
 case 'series':seriesKey=seriesKey==='gain'?'wealth':'gain';render();break
 case 'batch':Batch.open();break
 case 'import':pick();break
 case 'layout':pick('layout');break
 case 'forgetGrids':GridImport.forget(d.matchName);break
 case 'guide':Guide.open();break
 case 'help':help();break
 case 'review':review(pending[0]);break
 case 'elapsed':adjustInterval();break
 case 'clear':skipped=0;lastScan='';render();break
 case 'conflict':resolveConflict();break
 case 'prices':priceDialog();break
 case 'restoreHistory':Restore.open();break
 case 'backup':backupHistory();break
 case 'export':download(data.s);break
 case 'costs':costs();break
 case 'new':newSession();break
 case 'companion':Companion.open();break
 case 'discordSettings':AutoPost.open();break
 }
})
window.addEventListener('beforeunload',e=>{if(($('modal').open&&$('finishPriceStatus')&&$('apply')?.disabled)||Batch.opened||busy||autoDirty||dirty||AutoPost.busy()||pending.length||jobs.length||conflict){e.preventDefault();e.returnValue=true}})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(initial?.backupBlocked){
 saveError=true;cloud='Backup failed · export history, check disk space and restart'
 priceInfo();render()
 show('History opened for export only','<p>Ledger could not make its upgrade backup or the data belongs to a newer release. New saves are blocked. Export your history before closing. Check free disk space, folder permissions and your app version, then exit from the tray and restart.</p><div class="btnrow"><button id="safeExport" class="primary">Back up history</button></div>')
 $('safeExport').onclick=backupHistory
 $('close').hidden=true
 $('modal').addEventListener('cancel',e=>e.preventDefault())
}else{
 StrategyUI.init()
 StrategyAnalytics.init()
 MarketAlerts.init(market)
 window.addEventListener('hashchange',()=>{const guide=location.hash==='#guide',discord=location.hash==='#discord',companion=location.hash==='#companion';page=linkPage();if(page==='strategies')StrategyUI.syncSection();demo=null;render();if(page==='analytics')refresh();if(guide&&!$('modal').open)Guide.open();if(discord&&!$('modal').open)AutoPost.open();if(companion&&!$('modal').open)Companion.open()})
 priceInfo();render()
 DesktopUpdates.init()
 if(startWithCompanion)Companion.open()
 refresh();Companion.poll();GuideUpdates.init();Community.init();LocalAI.init()
 AutoPost.init(startWithDiscord)
 if(startWithGuide)Guide.open()
 setInterval(Companion.poll,1100)
 setInterval(()=>{if(!document.hidden||dirty)sync()},18000)
 setInterval(refresh,900000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){sync();Companion.poll();if(!$('modal').open)AutoPost.refresh();if(Date.now()-(market.checked||0)>900000)refresh()}})
}
