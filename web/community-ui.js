'use strict'
const GuideUpdates=(()=>{
 const D=CommunityData,path='#strategies/community'
 let filter='all',more=false,expanded=false,logs=false
 const lang={all:'All guides',kr:'Korean',cn:'Chinese',ru:'Russian',en:'English'}
 const date=t=>t?stamp(t):'Waiting for first check'
 const external=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noreferrer noopener">${esc(label)} ↗</a>`
 const button=id=>STRATEGY_NAMES[id]?`<button class="link" data-plan="${esc(id)}">${esc(STRATEGY_NAMES[id])} →</button>`:''
 function source(k){
  const v=Community.status().cache.sets[k]
  return v?`${D.names[k]} · ${esc(date(v.at))}${Community.status().cache.errors[k]?' · cached':''}`:''
 }
 function small(id){
  const {blocked,cache}=Community.status()
  if(blocked)return ''
  const tips=Community.all().filter(x=>D.applies(x,id)&&!x.stone&&!x.rate&&x.key!=='farm')
  const data=D.keys.filter(k=>D.mapped[k]===id&&cache.sets[k]?.sample)
  if(!tips.length&&!data.length)return ''
  return `<details class="cmAside"><summary>Community evidence · ${tips.length+data.length}</summary>
   ${data.map(k=>`<p><b>${cache.sets[k].sample.maps} maps</b> · ${external(D.urls[k],D.names[k])} · Checked ${esc(date(cache.sets[k].at))}${cache.errors[k]?' · cached':''}<br>Ledger uses these counts when you have no matching history or custom loot.</p>`).join('')}
   ${tips.slice(0,5).map(x=>`<p>${esc(x.note)} ${external(x.url,D.names[x.key])}${cache.errors[x.key]?' · cached':''}</p>`).join('')}
   <a href="${path}">See all community updates →</a></details>`
 }
 function stoneInfo(p){
  return p?.source?`<small class="cmStone">${external(D.urls[p.source],D.names[p.source])} · ${Community.status().cache.errors[p.source]?'Cached':'Checked'} ${esc(date(p.stamp))}</small>`:''
 }
 function rankNote(){
  const {cache,blocked}=Community.status()
  const used=Object.keys(D.mapped).filter(k=>cache.sets[k]?.sample)
  const cached=used.filter(k=>cache.errors[k])
  return `<div class="cmAside cmRank"><span>${blocked?'Different patch series detected. Using bundled samples.':used.length?'Community loot tables · '+used.length+' of 3 matched'+(cached.length?' · '+cached.length+' cached':'')+' · Your own data takes priority.':'Using bundled loot tables until matching community data is available.'}</span> <a href="${path}">Check community updates →</a></div>`
 }
 function badge(){
  const {scheduler,cache}=Community.status()
  return scheduler?.running?'<span class="cmPulse" aria-label="Checking"></span>':cache.changes.some(c=>c.at===cache.attempt&&c.at>Date.now()-86400000)?'<span class="cmPulse" aria-label="New updates"></span>':''
 }
 function sourceList(cache){
  return `<details data-cm-detail="sources" ${expanded?'open':''}><summary>Source status · ${D.keys.length} pages</summary>
   <div class="cmSources">${D.keys.map(k=>{
    const s=cache.sets[k],err=cache.errors[k]
    const status=err==='format'?'Couldn’t verify':err?'Unavailable':s?'Matched':'Pending'
    return `<div><span class="cmLang">${D.region[k]}</span> ${external(D.urls[k],D.names[k])}<span class="${err?'gold':s?'pos':'small'}">${status}</span><small>${s?(err?'Saved ':'Checked ')+esc(date(s.at)):'No saved result'}</small></div>`
   }).join('')}</div><p class="small">Checks request public pages only. If a page is unavailable or its fields don’t match, Ledger keeps its last usable result. The time shown records the check on this PC.</p></details>`
 }
 function history(cache){
  const events=cache.changes
  return `<details data-cm-detail="logs" ${logs?'open':''}><summary>Change history · ${events.length}</summary>
   ${events.length?events.map(c=>`<p class="cmEvent"><small>${esc(date(c.at))} · ${D.names[c.key]}</small>${esc(c.text)}</p>`).join(''):'<p class="small">New guides and changes to item counts and waystone rolls appear here. Price movements are tracked separately.</p>'}</details>`
 }
 function marketTable(cache){
  const set=cache.sets.farm
  if(!set)return ''
  const rows=set.items
  return `<div class="panel"><div class="row"><h2>Community returns</h2>${external(D.urls.farm,'Farm of Exile')}</div>
   <p class="small">${cache.errors.farm?'Cached':'Checked'} ${esc(date(set.at))} · Publisher estimates can use different costs, jackpots, gear and travel times. For your own comparison use <a href="#strategies/rankings">Ledger rankings</a>.</p>
   <div class="cmPrices">${rows.slice(0,more?rows.length:5).map((x,i)=>`<div><span class="cmIndex">${i+1}</span><span>${external(x.url,x.title)}</span><b class="${tone(x.rate)}">${fmt(x.rate,1)} <small>Div/h</small></b></div>`).join('')}</div>
   ${rows.length>5?`<button class="link" data-community="more">${more?'Show top 5':'See all '+rows.length+' estimates'}</button>`:''}</div>`
 }
 function discoveries(cache){
  const rows=Community.all().filter(x=>x.key!=='patch'&&x.key!=='farm')
   .filter(x=>filter==='all'||({kr:'kr',tw:'cn',cn:'cn',ru:'ru',nuke:'ru',city:'en'})[x.key]===filter)
   .sort((a,b)=>Number(!!b.stone)-Number(!!a.stone)||b.date.localeCompare(a.date))
  return `<div class="panel cmDiscover"><div class="row"><h2>Guide updates</h2><select aria-label="Filter guide language" id="cmLang">${Object.entries(lang).map(([k,label])=>`<option value="${k}" ${k===filter?'selected':''}>${label}</option>`).join('')}</select></div>
   <p class="small">English notes cover recognized mechanics. Open the source for the full guide. Different setups stay separate.</p>
   ${rows.map(x=>`<article class="cmLead"><div class="cmBy"><span class="cmLang">${D.region[x.key]}</span> ${D.names[x.key]}${x.date?' · '+esc(x.date):''}${cache.errors[x.key]?' · cached':''}</div>
    <h3>${external(x.url,x.title)}</h3><p>${esc(x.note)}</p><div class="hl">${x.key==='nuke'?D.nukeIDs.map(button).join(' '):button(x.route)}</div></article>`).join('')||'<div class="cmEmpty">No matching guide updates yet. Your bundled strategy guides are still available.</div>'}</div>`
 }
 function panel(){
  const {cache,scheduler:s,notice,fault,blocked,pending}=Community.status()
  const n=Community.refreshed().length
  const waiting=s?.running,ready=s&&s.hours!==0,busy=waiting||pending
  const patch=cache.sets.patch?.items[0]
  const sub=cache.attempt?date(cache.attempt):'Pending'
  const samples=Object.keys(D.mapped).filter(k=>cache.sets[k]?.sample)
  const newItems=cache.changes.filter(x=>x.at===cache.attempt)
  const next=!s?'Connecting…':!ready?'Manual only':waiting?'Checking now…':s.next<=Date.now()?'Due now':date(s.next)
  const info=waiting?'Checking public guides…':!s?'Connecting to the tray…':ready?'Every '+s.hours+' hours':'Manual checks'
  const state=!cache.attempt?'New checks run in the Windows tray.':!n?'No page matched this check. Keeping previous results.':newItems.length?newItems.length+' sources added or revised.':'No changes to guides or item counts.'
  return `<div class="cmPage">
   <div class="panel cmHead"><div class="row">
    <div><div class="eyebrow">Conquerors of Wraeclast · 1.0</div><h2>Community updates</h2></div>
    <div class="hl"><select id="cmSchedule" aria-label="Automatic community checks" ${!s||pending?'disabled':''}>${[12,24,0].map(n=>`<option value="${n}" ${(s?.hours??12)===n?'selected':''}>${n?'Every '+n+' hours':'Manual only'}</option>`).join('')}</select>
    <button class="primary" data-community="now" ${busy||!s?'disabled':''}>${busy?'Checking…':'Check now'}</button></div></div>
    <div class="cmStats" aria-live="polite">
    <div><small>Last check</small><strong>${esc(sub)}</strong></div>
    <div><small>Pages matched</small><strong>${cache.attempt?n+' / '+D.keys.length:'—'}</strong></div>
    <div><small>Next check</small><strong>${esc(next)}</strong></div>
    <div><small>Patch index${cache.errors.patch&&patch?' · cached':''}</small><strong>${patch?external(patch.url,patch.title):'Unconfirmed'}</strong></div></div>
    <div class="cmHelp"><b class="${ready?'pos':'gold'}">${info}</b> · ${state} ${ready?'Leave the crystal in the tray for automatic checks. Missed checks run at next launch.':'Choose a schedule to enable automatic checks.'}</div>
    ${blocked?'<div class="notice">The patch index shows a different release series. Live guide inputs are paused. The bundled strategies target 1.0.</div>':''}
    ${fault||notice?`<div class="notice" role="status">${esc(fault||notice)}</div>`:''}
   </div>
   <div class="cmGrid"><div>
   <div class="panel"><div class="row"><h2>Ranking inputs</h2><a href="#strategies/rankings">See rankings →</a></div>
    <p class="small">Matched loot counts update the default forecasts. Your runs and custom inputs come first. Ledger still uses your pace, local prices, jackpot settings and fog setup costs.</p>
    ${Object.entries(D.mapped).map(([key,id])=>{
     const row=cache.sets[key],used=!blocked&&samples.includes(key)
     return `<div class="cmSample"><div>${button(id)}<small>${external(D.urls[key],key==='abyss'?'Path of Trader':'Farm of Exile')}${used?' · '+esc(date(row.at)):''}</small></div>
     <div><b>${used?row.sample.maps+' maps':'Bundled'}</b><small>${used?cache.errors[key]?'Cached':'Matched':'Default counts'}</small></div></div>`
    }).join('')}
   </div>${discoveries(cache)}</div><div>${marketTable(cache)}
    <div class="panel cmChecks">${sourceList(cache)}${history(cache)}</div>
    <div class="panel cmNotes"><h3>What gets updated</h3>
     <p><a href="#strategies/ai">Set up local AI →</a> Review tactics from these sources and selected articles on this PC.</p>
     <p>Ledger checks fixed public pages. It reads guide links, selected roll targets, patch information and item counts. It never runs code from a guide.</p>
     <p>Stricter rolls do not raise modeled loot automatically. Guide text and other setups stay bundled until supported changes are available.</p>
     <p>Checks never send your screenshots, farming history, build or Discord details. Closing the dashboard leaves the tray running. Reopen the dashboard to apply downloaded changes.</p></div>
   </div></div></div>`
 }
 function init(){
  const root=$('strategies')
  root.addEventListener('change',e=>{
   if(e.target.id==='cmSchedule')Community.action(e.target.value)
   if(e.target.id==='cmLang'){filter=e.target.value;StrategyUI.display(true)}
  })
  root.addEventListener('click',e=>{
   const action=e.target.closest('button')?.dataset.community
   if(action==='now')Community.action('now')
   if(action==='more'){more=!more;StrategyUI.display(true)}
  })
  root.addEventListener('toggle',e=>{
   if(e.target.dataset.cmDetail==='sources')expanded=e.target.open
   if(e.target.dataset.cmDetail==='logs')logs=e.target.open
  },true)
 }
 return {init,small,stoneInfo,rankNote,badge,panel,path}
})()
