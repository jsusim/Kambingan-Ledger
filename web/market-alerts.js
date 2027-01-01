'use strict'
const MarketAlerts=(()=>{
 const storage='guide-opportunities-v1',farms=Object.keys(STRATEGY_NAMES).filter(id=>id!=='grand-mirror')
 const defaults={enabled:true,minDiv:1,minPct:0,direction:'both',farms}
 let config={},log=[],last=null,seen=0,version=0,compared=null,notice='',preview=false
 const number=n=>fmt(n,2)
 const timestamp=m=>Math.max(+m.checked||0,+m.tabletChecked||0,...(m.sources||[]).filter(x=>x.available).map(x=>+x.checked||0),
  +m.rates?.['waystone-tier-15']?.sourceChecked||0)
 const valid=m=>!!(m&&m.rates&&m.checked&&!m.stale&&['poe.ninja','POE 2 Economy'].includes(m.source)&&
  !/imported/i.test(m.warning||'')&&!Object.values(m.rates).some(x=>/Imported/.test(x?.source)))
 function init(start){
  const stored=get(storage,{})
  config={...defaults,...stored.config}
  config.farms=Array.isArray(config.farms)?farms.filter(k=>config.farms.includes(k)):farms
  log=Array.isArray(stored.log)?stored.log.slice(0,40):[]
  seen=Number(stored.seen)||0
  compared=stored.compared||null
  last=valid(start)?start:null
 }
 function persist(){
  version++
  put(storage,{config,log,seen,compared})
 }
 function refreshView(){
  version++
  if(page==='strategies')StrategyUI.display(true)
  banner()
 }
 function observe(next){
  if(!valid(next)||timestamp(next)<Date.now()-3600000){
   notice='Waiting for fresh market prices. Stale or imported snapshots can’t trigger alerts.'
   version++
   return
  }
  notice=''
  const at=timestamp(next),old=last
  if(old&&at<=timestamp(old))return
  last=next
  if(!old||at-timestamp(old)>86400000){compared=null;persist();return}
  const prev=timestamp(old)
  compared={prev,at}
  if(!config.enabled){persist();return}
  const before=GuideForecast.marketRows(old),after=GuideForecast.marketRows(next)
  const changes=OpportunityEngine.evaluate(before,after,config).filter(x=>config.farms.includes(x.id))
  if(!changes.length){persist();return}
  const key=x=>x.at+'-'+x.id
  const received=new Set(log.map(key))
  const batch=changes.map(x=>({...x,at,prev})).filter(x=>!received.has(key(x)))
  if(!batch.length)return
  log=[...batch,...log].slice(0,40)
  persist()
  if(!scope)return
  AutoPost.marketDigest(at,batch).then(status=>{
   if(status==='off'||!log.some(x=>x.at===at))return
   for(const entry of batch.slice(0,3))entry.delivery=status
   persist();refreshView()
  })
 }
 const unread=()=>log.filter(e=>e.at>seen)
 function badge(){return config.enabled&&unread().length?'<span class="watchDot">'+unread().length+'</span>':''}
 function banner(){
  const el=$('watchBanner')
  if(!el)return
  const rows=unread()
  el.hidden=!config.enabled||!rows.length||location.hash===FARM_SECTIONS.alerts.path
  if(el.hidden)return
  const first=rows[0]
  el.innerHTML=`<a href="#strategies/alerts">${rows.length} new market alert${rows.length===1?'':'s'} · ${esc(first.name)} <b class="${tone(first.delta)}">${sign(first.delta)} Div/h</b></a> <button class="link" id="watchRead">Mark read</button>`
  $('watchRead').onclick=markRead
 }
 function markRead(){
  seen=log[0]?.at||seen
  persist();refreshView()
 }
 const summary=x=>`<article class="watchEvent ${x.delta>0?'gain':'decline'}">
  <div><div class="watchHeadline"><h3>${esc(x.name)}</h3><span class="${tone(x.delta)}">${sign(x.delta)} Div/h ${x.pct==null?'':'('+sign(x.pct,1)+'%)'}</span></div>
   <p>${esc(x.cause)}.</p><small>${x.at?stamp(x.prev)+' to '+stamp(x.at):'Example only · fictional prices'}${x.caution?' · Check quote quality':''}${x.delivery?' · Discord '+esc(x.delivery):''}</small>
  </div>
  <div class="watchRate"><b>${number(x.before)} to ${number(x.after)}</b><small>Expected net Div/h</small></div>
  ${x.at?`<button class="link" data-risk="open" data-id="${esc(x.id)}">Analyze</button>`:''}</article>`
 const example={name:'Abyss & Depths',before:41,after:47.75,delta:6.75,pct:6.75/41*100,cause:'Omen of Light rose from 22 Div to 28 Div'}
 function display(){
  const selected=(id,enabled)=>`<label class="inline"><input type="checkbox" data-watch-input="farm" value="${id}" ${enabled?'checked':''}>${esc(STRATEGY_NAMES[id])}</label>`
  const dropdown=(name,label,values)=>`<label>${label}<select data-watch-input="${name}">${Object.entries(values).map(([k,v])=>`<option value="${k}" ${String(config[name])===k?'selected':''}>${v}</option>`).join('')}</select></label>`
  const off=!config.enabled||!config.farms.length
  const state=off?'Alerts paused':notice||!last?'Waiting for prices':!compared?'Baseline saved':'Monitoring'
  const text=off?'Enable tracking and select at least one farm.':notice||(!last?'A fresh price check is needed to start.':compared?'Compared '+stamp(compared.prev)+' with '+stamp(compared.at):'First price sample at '+stamp(timestamp(last))+'. Waiting for the next update.')
  return `<div class="watchPage">
   <div class="row rankHead"><div><h2>Farming opportunity alerts</h2><small>Checks on launch and every 15 minutes while the ledger is open. Sources can update less often.</small></div>
    <button data-estimate="refresh" ${fetching?'disabled':''}>${fetching?'Checking…':'Check prices now'}</button></div>
   <div class="watchGrid"><div>
    <div class="watchState panel"><div class="row"><h3 class="${off||notice?'gold':'pos'}">${state}</h3><b>${config.farms.length} of 13 farms</b></div>
    <p>${esc(text)}</p><p class="small">Comparisons use the same public guide samples at both prices, with jackpots, comparable drops and setup included. Personal history, custom costs and exclusions don’t trigger alerts.</p></div>
    <div class="row watchHeading"><h2>Recent changes</h2><div class="hl">${unread().length?'<button class="link" data-watch="read">Mark all read</button>':''}
     <button class="link" data-watch="preview">${preview?'Hide example':'Show example'}</button></div></div>
    ${preview?`<div class="watchExample"><small>Example only · No notification will be sent</small>${summary(example)}</div>`:''}
    ${log.length?`<div class="watchFeed">${log.map(summary).join('')}</div><p class="small">Up to 40 recent alerts. Filters apply to future price checks.</p>`:`<div class="panel watchEmpty"><h3>No alerts yet</h3><p>Qualifying changes will appear here with the previous estimate, new estimate and largest price driver.</p></div>`}
   </div>
   <aside><div class="panel"><h2>Alert settings</h2>
    <label class="inline watchMaster"><input type="checkbox" data-watch-input="enabled" ${config.enabled?'checked':''}>Track market changes</label>
    ${dropdown('direction','Notify me about',{both:'Gains and declines',up:'Gains only',down:'Declines only'})}
    <div class="watchThresholds">${dropdown('minDiv','Minimum Div/h',{0.1:'0.1',0.5:'0.5',1:'1',2:'2',5:'5',10:'10'})}
    ${dropdown('minPct','Minimum change',{0:'Any %',5:'5%',10:'10%',20:'20%',25:'25%',50:'50%'})}</div>
    <p class="small">Both limits apply to the move since the previous fresh check. Prices older than 24 hours start a new baseline.</p>
    <details id="watchFarms"><summary>Watched farms · ${config.farms.length} of 13</summary>
     <div class="hl"><button class="link" data-watch="all">Select all</button><button class="link" data-watch="none">Select none</button></div>
     ${farms.map(id=>selected(id,config.farms.includes(id))).join('')}</details>
    <p class="small">${scope?'Settings and alerts are saved on this PC.':'Guest settings and alerts last until reload.'}</p>
    </div>
    <div class="panel"><div class="row"><h2>Discord digest</h2><span class="tag">${AutoPost.marketEnabled()?(off?'Paused':'On'):'Off'}</span></div>
     <p class="small">Opt in separately to send up to three matching guide changes per check to your saved channel. Keep the desktop ledger open. No player or stash data is shared.</p>
     <button data-action="discordSettings">Discord settings</button></div>
   </aside></div></div>`
 }
 function action(b){
  const a=b.dataset.watch
  if(a==='read')return markRead()
  if(a==='preview')preview=!preview
  if(a==='all'||a==='none')config.farms=a==='all'?[...farms]:[]
  persist();refreshView()
  if(a==='all'||a==='none')$('watchFarms').open=true
 }
 function change(t){
  const type=t.dataset.watchInput
  if(type==='enabled')config.enabled=t.checked
  if(type==='direction')config.direction=t.value
  if(type==='minPct'||type==='minDiv')config[type]=Number(t.value)
  if(type==='farm')config.farms=farms.filter(id=>id===t.value?t.checked:config.farms.includes(id))
  persist();refreshView()
  if(type==='farm')$('watchFarms').open=true
  $('strategies').querySelector?.('[data-watch-input="'+type+'"]'+(type==='farm'?'[value="'+t.value+'"]':''))?.focus({preventScroll:true})
 }
 return {init,observe,display,action,change,banner,badge,revision:()=>version}
})()
