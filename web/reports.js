'use strict'
const Reports=(()=>{
 const groups=[['raw','Raw Divines'],['currency','Other currency'],['materials','Materials & other'],['jackpots','Jackpot items (≥ '+JACKPOT_DIV+' div each)']]
 function profitPanel(s,r,detail=false){
  const b=profitBreakdown(s,r),ok=r.paired
  const amount=(v,digits=detail?5:3)=>`<b class="${tone(v)}">${sign(v||0,digits)} div</b>`
  const pair=(label,v)=>`<div class="row"><span>${label}</span>${amount(v)}</div>`
  return `<div class="${detail?'':'panel '}recon profit">
   <div class="row"><h2>Profit breakdown</h2>${detail?'':'<button class="link" data-report="active">View details</button>'}</div>
   ${ok?groups.map(([key,label])=>pair(label,b[key])+(detail?b.items.filter(x=>x.group===key).map(x=>`<div class="row detailItem"><span>${esc(x.name)} × ${sign(x.delta,0)}</span>${amount(x.value)}</div>`).join(''):'')).join(''):'<p class="small">Opening balance saved. Scan a tab again to see what changed.</p>'}
   ${pair('Outside costs',-s.costs)}${pair('Other adjustment',s.adjust)}
   ${ok?`<div class="row totalLine"><strong>Net profit</strong>${amount(r.profit,detail?5:2)}</div>
   ${detail?`<div class="small">Net stack increases ${sign(b.increases,4)} div · decreases ${sign(b.decreases,4)} div. All stacks of the same item are combined.</div>`:''}`:''}
   ${detail?`<div class="sep small">${r.missing?esc(r.missing)+' unpriced. ':''}${r.rows.some(x=>x.n<2&&(x.first||x.last))?'First sightings set opening balances. ':''}Prices apply equally to opening and closing counts. Missing prices are excluded. Trades and transfers can affect results. Include only costs paid outside tracked tabs.</div>`:
   `<div class="row profitLinks"><button class="link" data-go="liquidation">Plan a sale →</button>${demo?'':'<button class="link" data-action="costs">Edit costs & maps</button>'}</div>`}
  </div>`
 }
 function pace(s,r){
  if(!r.paired)return ''
  const b=profitBreakdown(s,r)
  const active=r.pausedMs||r.pauseWarning?`<div class="sep small">
   <b>${elapsed(r.ms)} elapsed · ${elapsed(r.pausedMs)} paused · ${elapsed(r.activeMs)} active</b>
   <div>${r.activeRate!=null?`${fmt(r.activeRate)} net div/active hour · ${fmt(b.activeRegularRate)} without jackpot gains`:
    `${esc(r.pauseWarning)} Active rate unavailable.`}</div>
   </div>`:''
  return `<div class="sep pace"><div><small>Without jackpot gains</small><b>${fmt(b.regularRate)} div/h</b><small>${sign(b.regular)} div net</small></div>
   <div><small>Raw Divines</small><b>${fmt(b.rawRate)} div/h</b><small>${sign(r.raw)} orbs</small></div>
   ${s.maps?`<div><small>Net per map</small><b>${fmt(r.profit/s.maps)} div</b><small>${s.maps} maps</small></div>`:''}</div>
   <div class="small padtop">${b.jackpotGains?'The first rate excludes '+fmt(b.jackpotGains)+' div in gains from items worth at least '+b.jackpotDiv+' div each. Costs and losses still count.':'No net gains from items worth at least '+b.jackpotDiv+' div each. Both net rates match.'}</div>${active}`
 }
 function run(key){
  const s=key==='active'?active():[data.s,...data.history][Number(key)]
  if(!s)return {}
  return {s,r:summarize(s,s.frozen||(s===demo?START_RATES:market.rates),s.frozen||s===demo?{}:data.pins)}
 }
 function open(key,share=false){
  const {s,r}=run(key)
  if(!s)return
  if(share)return DiscordReport.open(s,r,s===demo)
  show('Session report',`<div class="row"><b>${esc(s.title)}</b><small>${s.priceFallback?'Saved or fallback prices':s.frozen&&s.priceCheckedAt?'Currency checked '+stamp(s.priceCheckedAt):s.frozen?'Saved prices':'Current prices'} · ${r.untimed?'Time unknown':elapsed(r.ms)}</small></div>
   ${bylineHtml(s)}
   ${ScanReview.history(s)}
   <div class="row padtop"><h2>${fmt(r.rate)} div/h</h2><span>${s.frames.length} shots · ${r.counts.size} tabs</span></div>
   ${pace(s,r)}<div class="sep">${profitPanel(s,r,true)}</div><div class="btnrow"><button id="shareReport">Share to Discord</button></div>`)
  $('shareReport').onclick=()=>DiscordReport.open(s,r,s===demo)
 }
 function inspect(fid){
  const group=checkpoints(snapshots(data.s,prices(),pins())).find(g=>g.id===fid)
  if(!group)return
  const fids=new Set(group.members.map(f=>f.id))
  show('Review checkpoint',`<p>${stamp(group.t)} · ${group.members.length} tabs · ${fmt(group.wealth)} div tracked</p>
   ${group.members.map(f=>`<div class="strip"><div><b>${esc(f.tab)}</b>
     <small>${f.paired?sign(f.interval,4)+' div · '+fmt(f.rate)+' div/h':'Baseline'}${f.miss?' · '+f.miss+' unpriced':''}</small>
     ${f.capturedAt!=null?`<small>Original · ${stamp(f.capturedAt)}</small>`:''}</div><button data-edit="${esc(f.id)}">Review</button></div>`).join('')}
   <p class="padtop small">Editing one tab’s time moves it to a separate checkpoint. Set a new time below to move the whole batch.</p>
   ${timeBox(group.t)}<div class="btnrow"><button id="retime" class="primary">Update batch time</button></div>`)
  $('retime').onclick=()=>{
   const t=Date.parse($('when').value)
   if(!Number.isFinite(t)||t<0)return alert('Enter a valid time.')
   if(data.s.frames.some(f=>!fids.has(f.id)&&f.t===t&&group.members.some(a=>a.tab===f.tab)))return alert('A tab already has a snapshot at that time.')
   for(const f of data.s.frames)if(fids.has(f.id)){f.t=t;f.approx=false}
   closeModal();save()
  }
 }
 function latest(group){
  return `<div class="panel"><div class="row"><h2>Latest batch</h2><span class="small">${stamp(group.t)}</span></div>
    ${group.members.map(f=>`<div class="strip"><div><b>${esc(f.tab)}</b> <span class="small">· ${f.paired} comparable stacks</span></div>
     <div class="hl"><b class="${tone(f.interval)}">${f.paired?sign(f.interval,4)+' div':'Baseline'}</b>${demo?'':`<button class="link" data-edit="${esc(f.id)}">Review</button>`}</div></div>`).join('')}
    <p class="small">Each tab compares against its previous scan. ${group.mixed?'The intervals differ, so there is no combined interval rate.':''}</p></div>`
 }
 return {open,profitPanel,pace,inspect,latest}
})()
