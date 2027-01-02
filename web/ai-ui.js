'use strict'
const AiUI=(()=>{
 const A=LocalAI
 const link=(url,text)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`
 const bill=x=>Number.isFinite(x)?fmt(x,3)+' Div':'Unpriced'
 function assessment(id){
  const {state:s,busy}=A.status(),pack=s.pack,x=s.reports[id]
  const clips=pack?.clips[id]||[],result=x?.result
  if(Community.status().blocked)return {tag:'Patch hold',why:'The guide targets a different patch series. Reviews are on hold.'}
  if(!pack)return {tag:'Waiting',why:'Waiting for a community check and a local model.'}
  if(!A.current(pack.batch))return {tag:'Outdated',why:'This research is from an earlier check. Wait for a new review before using it.'}
  if(!clips.length)return {tag:'No match',why:'No matching passage was found for this strategy. Keep the guide as your starting point.'}
  if(!x)return {tag:busy?'In queue':'Pending',why:'Guide passages are ready for the local model.'}
  if(x.error)return {tag:'Unverified',why:'The answer failed local checks. Ledger kept your guide unchanged.'}
  if(!result||result.decision==='insufficient')return {tag:'Inconclusive',why:'The model found too little support for a recommendation.'}
  const stone=A.choices(id)[result.choice]
  if(!stone||stone.summary!==x.stone)return {tag:'Outdated',why:'The waystone filters changed. Review the current guides again.'}
  return {tag:result.decision==='test'?'Try a change':'Keep setup',result,clips,stone,at:x.at}
 }
 function explain(a){
  if(!a.result)return `<p>${esc(a.why)}</p>`
  const x=a.result
  return `<div class="aiAdvice"><p><b>${esc(x.advice)}</b></p><p>${esc(x.reason)}</p><p class="aiRisk"><strong>Tradeoff</strong> · ${esc(x.risk)}</p>
   <p>${link(a.stone.target,a.stone.summary)}</p>
   <div class="aiEvidence"><small>Source passages · ${esc(stamp(a.at))}</small>
   ${x.sources.map(i=>{const e=a.clips[i-1];return `<blockquote>${esc(e.text)}<br>${link(e.url,A.names[e.key]+' · '+e.title)}</blockquote>`}).join('')}</div></div>`
 }
 function small(id){
  const {state:s}=A.status()
  if(!s.enabled||!s.pack)return ''
  const a=assessment(id)
  return `<details class="cmAside aiSmall" ${a.result?.decision==='test'?'open':''}><summary>Local AI · ${esc(a.tag)}</summary>${explain(a)}
   <a href="#strategies/ai">Compare all strategies →</a></details>`
 }
 function setup(ctx){
  const {state:s,models,busy,available,ready}=ctx
  const labels=['Qwen3 1.7B · Smaller','Qwen3 4B · Recommended','Qwen3 8B · Larger']
  const off=busy||!ready?'disabled':''
  return `<div class="panel aiSetup"><div class="row"><h2>${s.enabled?'Model settings':'Set up on this PC'}</h2>
   <span class="small">${available===null?'Local connection only':available.length?'Detected · '+available.join(', '):'No supported model detected'}</span></div>
   <div class="aiSteps">
    <div><small>01 / Install</small><h3>${link('https://ollama.com/download/windows','Ollama for Windows')}</h3><p>Install it once and leave it running. The model uses your PC’s memory and processing power.</p></div>
    <div><small>02 / Choose your model</small><label><select id="aiModel" aria-label="Local model" ${off}>${models.map((m,i)=>`<option value="${m}" ${s.model===m?'selected':''}>${labels[i]}${available?.includes(m)?' · Installed':''}</option>`).join('')}</select></label>
    <p>Run this once in PowerShell</p><div class="aiCmd"><code>ollama pull ${s.model}</code><button class="link" data-ai="copy">Copy</button></div></div>
    <div><small>03 / Connect</small><h3>Check your model</h3><p>After the download, select Detect model and then Enable reviews. You can pause anytime.</p>
     <button data-ai="detect" ${off}>Detect model</button></div>
   </div></div>`
 }
 const unit=r=>r?.tab==='grand'?'island':'map'
 function delta(m){
  const per=unit(m?.r)
  if(!Number.isFinite(m?.hourly))return per==='island'
   ?'Enter island costs, drops and total time including travel in Rankings to calculate your break-even point.'
   :'Set costs, drops and map time in Rankings to calculate your break-even point.'
  if(m.hourly<=0)return 'To break even at this pace, recover '+bill(-m.net)+' more per '+per+' before any new expenses.'
  return 'If a change adds one minute per '+per+', you need '+bill(m.hourly/60)+' more loot per '+per+' plus any extra costs to hold this rate.'
 }
 function row(r,m,i){
  const a=assessment(r.id),has=!!a.result
  const kind=!m?'Setup':m.hourly==null?'Needs inputs':fmt(m.hourly,2)+' Div/h'
  return `<details class="aiRoute" data-ai-card="${r.id}">
   <summary><span class="aiNumber">${m?String(i+1).padStart(2,'0'):'+'}</span>
    <span class="aiRouteName">${esc(r.name)}</span><span class="aiTag ${has?a.result.decision:''}">${a.tag}</span>
    <span class="aiValue">${kind}${m?.caution&&m.hourly!=null?' *':''}</span></summary>
   <div class="aiBody">${explain(a)}
    <div class="aiCompare">${m?`<small>${esc(m.label)} · ${bill(m.cost)}/${unit(r)} · ${Number.isFinite(m.minutes)?fmt(m.minutes,2)+' min/'+unit(r):'Enter time'}${m.use?' · Includes Grand Mirror setup':''}</small><p>${delta(m)}</p>`:'<p>Grand Mirror is preparation. Rankings spread its cost and time over the payout maps.</p>'}
    <small><b>What to measure</b> · ${esc(ROUTE_NOTES[r.id].check)}</small>
    <button class="link" data-plan="${r.id}">Open strategy guide →</button></div>
   </div></details>`
 }
 function panel(){
  const ctx=A.status(),{state:s,phase,total,step,notice,busy,ready,routes,failedSave,backoff}=ctx
  const {scheduler:sch,blocked}=Community.status(),p=s.pack
  const hours=sch?.hours??12
  const matched=routes.filter(r=>p?.clips[r.id]?.length).length
  const count=routes.filter(r=>assessment(r.id).result).length
  const projected=GuideForecast.projections(),prep=routes.find(x=>x.id==='grand-mirror')
  const title=!ready?'Connecting…':!s.enabled?'Off':blocked?'Patch hold':busy?'Working':sch?.running?'Reading guides':backoff>Date.now()?'Retry pending':s.completed&&A.current(s.completed)?'Reviewed':'Enabled'
  const schedule=`<select aria-label="Community schedule" id="aiSchedule" ${!sch||busy?'disabled':''}>${[12,24,0].map(n=>`<option value="${n}" ${hours===n?'selected':''}>${n?'Every '+n+' hours':'Manual only'}</option>`).join('')}</select>`
  const info=busy?phase+(total?' · '+(step+1)+' of '+total:''):blocked?'A different patch series was detected. Reviews are paused.':notice||(!s.enabled?'Start with the three steps below.':sch?.running?'Waiting for the community check.':'Leave the dashboard open or minimized for AI reviews.')
  return `<div class="cmPage aiPage"><div class="panel cmHead">
    <div class="row"><div><div class="eyebrow">On this PC · ${s.model}</div><h2>Local strategy reviews</h2></div>
    <div class="hl">${schedule}
     ${s.enabled?'<button data-ai="off">Pause</button>':''}
     <button class="primary" data-ai="${s.enabled?'review':'on'}" ${!ready||!sch||busy||blocked||s.enabled&&sch.running?'disabled':''}>${s.enabled?'Review again':'Enable reviews'}</button></div></div>
    <p>Compare current guides with community tactics in English, Korean, Chinese and Russian. Get an English suggestion and check its original sources.</p>
    <div class="cmStats">
     <div><small>Local AI</small><strong>${title}</strong></div>
     <div><small>Pages read</small><strong>${p?p.read+' / '+p.planned:'—'}</strong></div>
     <div><small>Routes with evidence</small><strong>${p?matched+' / '+routes.length:'—'}</strong></div>
     <div><small>Cited reviews</small><strong>${p?count+' / '+routes.length:'—'}</strong></div>
    </div>
    <div class="row"><div class="cmHelp" role="status">${esc(info)}</div><a href="#strategies/community">Community sources →</a></div>
    ${busy&&total?`<progress aria-label="Review progress" max="${total}" value="${step}"></progress>`:''}
    ${failedSave?'<div class="notice">Could not save these settings. Check your disk space before leaving.</div>':''}
    ${backoff>Date.now()&&s.enabled&&hours?`<small>Next retry after ${esc(stamp(backoff))}.</small>`:''}
   </div>
   ${s.enabled?`<details class="aiSettings" data-ai-card="settings" ${ctx.available?.includes(s.model)?'':'open'}><summary>Model &amp; installation · ${s.model}</summary>${setup(ctx)}</details>`:setup(ctx)}
   <div class="panel aiBoard">
    <div class="row"><h2>Strategy comparison</h2><a href="#strategies/rankings">Edit costs &amp; pace →</a></div>
    <p>${s.enabled?'Expand a strategy for advice and a break-even check. ':''}Baseline net Div/h follows your Rankings settings ${projected[0]?.config?.consistent?'without':'with'} jackpots. An AI suggestion never increases the forecast on its own.</p>
    <div class="row aiSub"><small>${market.checked?'Prices checked '+esc(stamp(market.checked)):'Reference prices'}${market.warning?' · Price warning':''} · * Uncertain inputs</small>
     <small>${p?'Research batch '+esc(stamp(p.batch)):'No research batch'}</small></div>
    ${projected.map((m,i)=>row(m.r,m,i)).join('')}${row(prep,null,projected.length)}
   </div>
   <div class="panel aiAbout"><h2>What runs automatically</h2>
    <p>Community and Local AI share the schedule above. The tray can download the main pages while the dashboard is closed. Keep the dashboard open or minimized for AI, or reopen to catch up. Select <a href="#strategies/community">Community → Check now</a> for new sources. Review again reuses the latest passages.</p>
    <p>Ledger reads approved public guides and follows selected article links. It cannot search the whole web or private chats. Only matched passages and public guide estimates go to Ollama on this PC. Your stash, sessions, build and Discord settings stay out of the prompt.</p>
    <p>Models can misinterpret a source. Check the passage and compare your own runs. AI can suggest an existing T15 or T16 search. Full-use tablet rules, prices and trade filters stay under Ledger’s control.</p>
   </div></div>`
 }
 // Preserve open comparisons during progress and price refreshes.
 function draw(nav){
  const root=$('strategies'),prior=new Map([...root.querySelectorAll('[data-ai-card]')].map(x=>[x.dataset.aiCard,x.open]))
  const focus=document.activeElement?.id
  root.innerHTML=nav+panel()
  for(const x of root.querySelectorAll('[data-ai-card]'))if(prior.has(x.dataset.aiCard)&&!(x.dataset.aiCard==='settings'&&A.status().available?.length===0))x.open=prior.get(x.dataset.aiCard)
  if(['aiSchedule','aiModel'].includes(focus))$(focus)?.focus?.({preventScroll:true})
 }
 return {draw,panel,assessment,small,delta}
})()
