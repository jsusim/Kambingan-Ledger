'use strict'
const StrategyAnalytics=(()=>{
 const hour=3600000
 const keyOf=name=>name.trim().replace(/\s+/g,' ').toLowerCase()
 const metrics={netRate:'Net div/h',regularRate:'Consistent div/h',grossRate:'Gross div/h',perMap:'Net div/map',roi:'ROI'}
 const filters={mode:'live',days:0,include:true,sort:'netRate',overrides:true}
 let selected='',sample=null,beforeSample=null,shown=[],lastHTML=''
 function valuation(s,rates,pins,threshold){
  if(!rates)return {reason:'No saved finish prices'}
  const r=summarize(s,rates,pins)
  if(r.untimed||!r.ms)return {reason:'Needs two distinct snapshot times'}
  if(r.rows.some(x=>x.n<2&&x.last))return {reason:'Some occupied stacks were scanned only once'}
  const missing=new Map(),quality=new Set()
  for(const row of r.rows){
   if(!row.delta)continue
   const k=slug(row.name)
   if(row.div==null)missing.set(k,(missing.get(k)||0)+row.delta)
   if(row.source==='Override')quality.add('override')
   if(row.thin)quality.add('thin market')
   if(/Reference|Cached/i.test(row.source))quality.add('reference or cached')
  }
  const unknown=[...missing].filter(([,n])=>n)
  if(unknown.length)return {reason:'No price for '+r.rows.find(x=>slug(x.name)===unknown[0][0]).name+(unknown.length>1?' and '+(unknown.length-1)+' more':'')}
  if(r.rate==null)return {reason:'Needs a matching priced stack'}
  const b=profitBreakdown(s,r,threshold)
  if(s.scanIssues?.length)quality.add("estimated · unresolved scans")
  if(r.pauseWarning)quality.add('uncertain active time')
  return {profit:r.profit,gross:r.net,regular:b.regular,jackpots:b.jackpotGains,items:b.items,quality:[...quality],
   pausedMs:r.pausedMs,activeMs:r.activeMs,activeRate:r.activeRate,activeRegularRate:b.activeRegularRate}
 }
 function combine(rows){
  const sum=f=>rows.reduce((acc,x)=>acc+f(x),0)
  const ms=sum(x=>x.ms),count=rows.length,cost=sum(x=>x.s.costs),adjust=sum(x=>x.s.adjust)
  const net=sum(x=>x.value.profit),regular=sum(x=>x.value.regular),gross=sum(x=>x.value.gross)
  const jackpots=sum(x=>x.value.jackpots)
  const maps=count&&rows.every(x=>x.s.maps>0)?sum(x=>x.s.maps):null
  const rate=n=>ms?n*hour/ms:null
  // Sum durations before division. Never drop a run to produce a better active rate.
  const pausedMs=sum(x=>x.value.pausedMs),activeMs=ms-pausedMs
  const active=n=>activeMs&&rows.every(x=>x.value.activeRate!=null)?n*hour/activeMs:null
  const paired=rows.filter(x=>x.change!=null)
  return {rows,count,ms,cost,adjust,maps,net,gross,regular,jackpots,active:rows.some(x=>!x.index),
   netRate:rate(net),grossRate:rate(gross),regularRate:rate(regular),perMap:maps?net/maps:null,
   pausedMs,activeMs,activeRate:active(net),activeRegularRate:active(regular),
   roi:count&&rows.every(x=>x.s.costs>0)?net*100/cost:null,
   matched:paired.length,change:paired.length?paired.reduce((n,x)=>n+x.change,0):null}
 }
 function analyze(current,history,rates,pins={},opts={}){
  const {mode='live',days=0,include=true,sort='netRate',now=Date.now(),overrides=true}=opts
  const saved=mode==='saved',cutoff=days?now-days*24*hour:0
  const groups=new Map(),ranked=[],excluded=[]
  let older=0
  for(const [index,s] of [current,...history].entries()){
   if(!s||!s.frames.length||(!index&&(!include||saved)))continue
   let end=0,start=Infinity
   for(const f of s.frames){end=Math.max(end,f.t);start=Math.min(start,f.t)}
   if(end<cutoff){older++;continue}
   const name=strategyLabel(s).trim(),key=keyOf(name)
   const row={name,key,index,s,end,ms:end-start}
   if(!name){excluded.push({...row,reason:'Choose a strategy'});continue}
   const live=valuation(s,rates,overrides?pins:{},opts.threshold)
   const finish=index?valuation(s,s.frozen,{},opts.threshold):{reason:'In progress'}
   const value=saved?finish:live
   if(value.reason){excluded.push({...row,reason:value.reason});continue}
   const change=live.reason||finish.reason?null:live.profit-finish.profit
   Object.assign(row,{live,finish,value,change})
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(row)
   ranked.push(row)
  }
  const list=Array.from(groups,([key,rows])=>({key,name:rows[0].name,...combine(rows.sort((a,b)=>b.end-a.end))}))
  list.sort((a,b)=>(b[sort]??-Infinity)-(a[sort]??-Infinity)||b.ms-a.ms||a.name.localeCompare(b.name))
  return {list,total:combine(ranked),excluded,older}
 }
 // Compare the same signed quantities at two prices. Opening inventory never contributes.
 function movement(group,rates,pins){
  const items=new Map()
  for(const x of group.rows){
   if(x.change==null)continue
   for(const v of x.live.items){
    const key=slug(v.name),unit=price(v.name,rates,pins),past=price(v.name,x.s.frozen,{})
    const m=items.get(key)||{name:v.name,unit,delta:0,impact:0,low:Infinity,high:0}
    m.delta+=v.delta
    m.impact+=v.delta*(unit.div-past.div)
    m.low=Math.min(m.low,past.div);m.high=Math.max(m.high,past.div)
    items.set(key,m)
   }
  }
  return [...items.values()].sort((a,b)=>Math.abs(b.impact)-Math.abs(a.impact))
 }
 function guide(id){
  const key=keyOf(STRATEGY_NAMES[id]||'')
  const {list}=analyze(data.s,data.history.filter(s=>keyOf(strategyLabel(s))===key),market.rates,data.pins,{threshold:GuideForecast.cutoff()})
  return list.find(g=>g.key===key)
 }
 function example(){
  const now=Date.now(),cases=[
   ['boxes',65,28,3,3,12],['rares',50,24,5,4,10],['abyss',75,34,2,5,14],
   ['lineage',95,32,4,7,16],['boxes',80,35,3,4,11],['rares',85,30,6,7,17],['abyss',50,20,1,3,8]]
  return cases.map(([strategy,min,div,orbs,costs,maps],i)=>{
   const end=now-(i*18+1)*hour
   const item=i===2?'Azmeri Reliquary Key':i%2?'Perfect Exalted Orb':'Fracturing Orb'
   const q={'Divine Orb':56,[item]:0}
   const s={strategy,title:'Example run '+(i+1),maps,costs,adjust:0,frames:[
    {t:end-min*60000,tab:'Currency',q},{t:end,tab:'Currency',q:{'Divine Orb':56+div,[item]:i===2?1:orbs}}]}
   s.frozen={[slug(item)]:{div:i===2?220:i%2?3.1:3.2,source:'Example'}}
   return s
  })
 }
 const runs=n=>fmt(n,0)+(n===1?' run':' runs')
 const money=v=>v==null?'—':sign(Math.abs(v)<1e-9?0:v,Math.abs(v)<0.01?5:2)
 const options=(choices,current)=>Object.entries(choices).map(([k,v])=>`<option value="${k}" ${String(current)===k?'selected':''}>${v}</option>`).join('')
 function priceStatus(){
  return `<span class="led ${market.checked&&!market.stale&&!fetching?'on':''}">${esc(market.source||'Reference prices')}${market.checked?' · checked '+stamp(market.checked):''}</span>
   <span>Checks every 15 min</span><button class="link" data-analytics="refresh" ${fetching?'disabled':''}>${fetching?'Checking prices…':'Refresh prices'}</button>
   <button class="link" data-action="prices">Price sources</button>`
 }
 function controls(){
  const live=filters.mode==='live'
  return `<div class="row an-controls">
   <div class="hl"><div class="an-mode" role="group" aria-label="Price basis">
    <button data-analytics="live" aria-pressed="${live}">Live prices</button><button data-analytics="saved" aria-pressed="${!live}">At finish</button>
   </div><select aria-label="Time period" id="anDays">${options({0:'All time',7:'Last 7 days',30:'Last 30 days',90:'Last 90 days'},filters.days)}</select>
   ${!sample&&live?`<label><input type="checkbox" id="anCurrent" ${filters.include?'checked':''}>Include current run</label>
    ${Object.keys(data.pins).length?`<label><input type="checkbox" id="anPins" ${filters.overrides?'checked':''}>Use price overrides</label>`:''}`:''}</div>
   ${GuideForecast.cutoffPicker("anCutoff")}<button class="link" data-analytics="method">How it’s calculated</button></div>`
 }
 function watch(pins){
  const names=['Exalted Orb','Chaos Orb',"Hinekora's Lock",'Mirror of Kalandra']
  return `<div class="panel"><div class="row"><h2>Market watch</h2><small>Latest value per item in div</small></div><div class="an-watch">${names.map(n=>{
   const p=price(n,market.rates,pins)
   return `<div><span>${esc(n)}</span><b>${fmt(p.div,p.div<1?6:2)} <small>div</small></b><small>${esc(p.source)}${p.thin?' · thin market':''}</small></div>`
  }).join('')}</div></div>`
 }
 function empty(result){
  const earlier=result.older>0,hidden=filters.mode==='saved'||!filters.include
  return `<div class="panel an-welcome"><div><div class="eyebrow pos">Strategy comparison</div>
   <h2>${earlier?'No eligible runs in this period':result.excluded.length?'Your runs need a little more detail':hidden?'No completed runs to compare':'Which farm pays off most often?'}</h2>
   <p>${earlier?'Widen the date range to see earlier sessions.':result.excluded.length?'Check the runs below to see what’s missing.':'Choose a strategy and scan the same tabs at the start and end. Compare net div/hour, earnings per map and returns without jackpot drops.'}</p>
   <div class="hl">${!sample?`<button class="primary" data-action="costs">Set player &amp; strategy</button><button data-analytics="example">Explore example</button>`:''}
   ${earlier||hidden?'<button data-analytics="reset">Show all live runs</button>':''}</div></div>
   <div class="an-rule"><div class="eyebrow">Jackpot threshold</div><strong>${GuideForecast.cutoff()}+ <span>div each</span></strong><p>A single item worth ${GuideForecast.cutoff()} div counts. A stack of ${GuideForecast.cutoff()} one-div items stays in consistent profit.</p></div></div>`
 }

 function overview(total){
  const t=total
  return `<div class="metrics">
   ${metric('Net return',fmt(t.netRate),'div/h',runs(t.count)+' · '+elapsed(t.ms)+(t.active?' · current included':''),tone(t.net))}
   ${metric('Consistent return',fmt(t.regularRate),'div/h',fmt(t.jackpots)+' div in jackpot gains excluded',tone(t.regular))}
   ${metric('Net profit',money(t.net),'div',fmt(t.cost)+' div in outside costs',tone(t.net))}
   ${metric('Live vs. finish',money(t.change),'div',t.matched?runs(t.matched)+' with both prices':'No comparable finished runs',tone(t.change))}
  </div>`
 }
 function leaderboard(list){
  const {sort}=filters,max=Math.max(1e-10,...list.map(g=>Math.abs(g[sort]||0)))
  return `<div class="panel an-board"><div class="row"><div><h2>Strategy rankings</h2>
    <small>${filters.mode==='live'?'Latest available prices':'Prices saved at the end of each run'} · Hourly rankings include breaks. Consistent excludes gains on items worth ≥ ${GuideForecast.cutoff()} div each.</small></div>
    <label>Rank by <select id="anSort">${options(metrics,sort)}</select></label></div>
   <div class="table"><table><thead><tr><th>Strategy</th>${Object.entries(metrics).map(([k,title])=>`<th ${k===sort?'aria-sort="descending" class="pos"':''}>${title}${k===sort?' ↓':''}</th>`).join('')}<th>Price effect</th></tr></thead>
    <tbody>${list.map((g,i)=>{
     const on=selected===g.key
     return `<tr class="${on?'chosen':''}"><td><div class="an-name">
      <span>${g[sort]==null?'–':i+1}</span><div><button class="link" data-analytics="select" data-row="${i}" aria-pressed="${on}">${esc(g.name)}</button>
      <small>${runs(g.count)} · ${elapsed(g.ms)}${g.active?' · ongoing':''}</small>
      <div class="an-meter"><i class="${tone(g[sort])}" style="width:${100*Math.abs(g[sort]||0)/max}%"></i></div></div></div></td>
      ${Object.keys(metrics).map(k=>`<td data-label="${metrics[k]}" class="${k===sort?'an-rank '+tone(g[k]):''}">${fmt(g[k])}${k==='roi'&&g.roi!=null?'%':''}</td>`).join('')}
      <td data-label="Price effect" class="${tone(g.change)}">${money(g.change)}${g.matched?' div':''}</td></tr>`
    }).join('')}</tbody></table></div>
    <p class="small an-foot">Select a strategy to inspect its runs. A dash means there’s no comparison, map count or qualifying cost. Price effect is the change in net div from finish prices to today’s quotes.</p></div>`
 }
 function detail(g,pins){
  const changes=movement(g,market.rates,pins)
  const jackpotItems=new Map()
  for(const x of g.rows)for(const v of x.value.items){
   if(v.group!=='jackpots'||v.delta<=0)continue
   const item=jackpotItems.get(slug(v.name))||{name:v.name,qty:0,div:0}
   item.qty+=v.delta;item.div+=v.value;jackpotItems.set(slug(v.name),item)
  }
  const quality=new Set(g.rows.flatMap(x=>[...x.value.quality,...(x.s.frames.some(f=>f.approx)?['approximate time']:[]),...(filters.mode==='saved'&&x.s.priceFallback?['fallback prices']:[])]))
  return `<div class="panel an-inspect" id="anDetail" tabindex="-1">
   <div class="row"><div><div class="eyebrow">Strategy details</div><h2>${esc(g.name)}</h2></div>
    <div class="hl"><b class="${tone(g.net)}">${money(g.net)} div net</b>
    <span class="small">${g.maps?fmt(g.maps)+' maps · ':''}${elapsed(g.ms)} elapsed${g.count===1?' · Single run':''}</span></div></div>
   <p class="small">${money(g.gross)} div stash change &nbsp; · &nbsp; ${fmt(g.cost)} div outside costs &nbsp; · &nbsp; ${money(g.adjust)} div adjustments</p>
   ${g.pausedMs?`<p class="small">${elapsed(g.pausedMs)} paused · ${elapsed(g.activeMs)} active · ${g.activeRate==null?'Active rate unavailable for one or more runs':`<b>${fmt(g.activeRate)} net div/active hour</b> · ${fmt(g.activeRegularRate)} without jackpot gains`}</p>`:''}
   ${quality.size?`<p class="small gold">Review estimates · ${[...quality].join(' · ')}</p>`:''}
   ${jackpotItems.size?`<div class="an-gains"><b>Jackpot gains excluded from consistent div/h</b>${[...jackpotItems.values()].map(v=>`<span>${esc(v.name)} × ${fmt(v.qty,0)} &nbsp; ${money(v.div)} div</span>`).join('')}</div>`:''}
   <div class="table"><table><thead><tr><th>Run</th><th>Time</th><th>Maps</th><th>Cost</th><th>Net at finish</th><th>Live net</th><th>Consistent div/h</th>${sample?'':'<th>Report</th>'}</tr></thead>
    <tbody>${g.rows.map(x=>`<tr><td>${esc(x.s.title)}<small>${x.index?stamp(x.end):'Current run'}${x.s.priceFallback?' · fallback at finish':''}</small></td><td>${elapsed(x.ms)}${x.value.pausedMs?`<small>${elapsed(x.value.activeMs)} active</small>`:''}</td><td>${fmt(x.s.maps||null)}</td><td>${fmt(x.s.costs)} div</td>
     ${[x.finish,x.live].map(v=>v.reason?`<td title="${esc(v.reason)}">—</td>`:`<td class="${tone(v.profit)}">${money(v.profit)} div</td>`).join('')}
     <td>${fmt(x.value.regular*hour/x.ms)}</td>${sample?'':`<td><button class="link" data-report="${x.index}">${x.index&&x.s.frozen?'At finish':'Session'}</button></td>`}</tr>`).join('')}</tbody></table></div>
   <div class="row sep"><h3>Price impact by item</h3><small>${runs(g.matched)} with both prices · ${money(g.change)}${g.matched?' div':''}</small></div>
   ${changes.length?`<div class="table"><table><thead><tr><th>Item</th><th>Net quantity</th><th>Finish div/item</th><th>Live div/item</th><th>Effect on net</th></tr></thead><tbody>
   ${changes.map(m=>`<tr><td>${esc(m.name)}<small>${esc(m.unit.source)}${m.unit.thin?' · thin market':''}</small></td><td>${sign(m.delta,0)}</td>
    <td>${fmt(m.low,6)}${m.low!==m.high?' – '+fmt(m.high,6):''}</td><td>${fmt(m.unit.div,6)}</td><td class="${tone(m.impact)}">${money(m.impact)} div</td></tr>`).join('')}</tbody></table></div>`:
   `<p class="small">${g.matched?'No net item changes in comparable runs.':'Finish a run with saved prices to see how the market changes its value.'}</p>`}
  </div>`
 }
 function skipped(rows){
  if(!rows.length)return ''
  return `<div class="panel an-skipped"><h2>Outside the rankings · ${runs(rows.length)}</h2>
   ${rows.map(x=>`<div class="strip"><div><b>${esc(x.s.title)}</b><small>${x.index?stamp(x.end):'Current run'} · ${esc(x.reason)}</small></div>
    ${sample?'':!x.index?'<button data-action="costs">Edit current run</button>':!x.name?`<button data-analytics="assign" data-index="${x.index}">Assign strategy</button>`:`<button class="link" data-report="${x.index}">Review</button>`}</div>`).join('')}</div>`
 }
 function display(){
  const pins=sample||!filters.overrides?{}:data.pins
  const result=analyze(sample?null:data.s,sample||data.history,market.rates,pins,{...filters,threshold:GuideForecast.cutoff()})
  shown=result.list
  const group=shown.find(g=>g.key===selected)||shown[0]
  selected=group?.key||''
  const html=(sample?`<div class="notice info row"><span><b>Example only</b> · Fictional runs and finish prices. Live values use the latest available quotes.</span><button data-analytics="exit">Exit example</button></div>`:'')
   +controls()+(group?overview(result.total)+leaderboard(shown)+detail(group,pins):empty(result))
   +skipped(result.excluded)+(group?'':watch(pins))
  if(html!==lastHTML){$('analytics').innerHTML=html;lastHTML=html}
 }
 function method(){
  show('How strategy returns work',`<div class="an-method">
   <h3>Live prices vs. at finish</h3><p>Live prices revalue each run’s item changes using current quotes. At finish uses prices stored in History. Neither changes saved counts or prices. Checks run on opening and every 15 minutes. The sources can cache quotes for longer.</p>
   <h3>Gross and net</h3><p>Gross is the change in tracked quantities valued at a single set of prices. Net adds adjustments and subtracts outside costs in div as entered. Don’t deduct a cost twice if it already left a tracked tab.</p>
   <h3>Consistent div/hour</h3><p>Each item worth at least ${GuideForecast.cutoff()} div per unit qualifies. After combining tabs within a run, only positive net gains on those items are removed. Losses stay in. Changing price modes can move an item across the threshold. The cutoff applies to Analytics and strategy forecasts in this browser. Session reports, Discord and CSV exports always use ${JACKPOT_DIV} Div per item. Stash counts alone can’t distinguish drops from trades or gifts.</p>
   <h3>Rankings and price effect</h3><p>Rates divide totals by the combined time from first to last snapshot per run, including breaks. The date filter uses the last snapshot. End and live quotes must both be available for price effect. Unchanged opening inventory has no effect.</p>
   <p>Strategy details also show net return per active hour when you record breaks. Only the portions between the first and last scans are deducted. If an included run has scans during a break or approximate times in a run with breaks, the combined active rate stays blank.</p>
   <p>Net per map requires a map count on every included run. ROI is total net divided by total outside costs, shown as a percentage when all included runs have positive recorded costs. Missing prices for net changes, unpaired occupied stacks, missing labels or ambiguous times keep a run out of rankings.</p></div>`)
 }
 function assign(index){
  const s=data.history[index-1]
  if(!s||strategyLabel(s)||sample)return
  show('Assign a farming strategy',`<p>${esc(s.title)} · ${stamp(ordered(s).at(-1)?.t)}</p>${strategyInput('anLabel')}<p class="small padtop">Only the label in History changes. Saved prices and previous Discord messages stay as they are.</p><div class="btnrow"><button id="anApply" class="primary">Save strategy</button></div>`)
  $('anApply').onclick=()=>{
   if(!$('anLabel').value.trim())return $('anLabel').focus()
   if(s!==data.history[index-1]||strategyLabel(s)||conflict){closeModal();return toast('Review History and try again.')}
   setRunLabels(s,s.playerName,$('anLabel').value)
   selected=keyOf(strategyLabel(s));closeModal();save()
  }
 }
 function exitExample(){if(sample){sample=null;selected=beforeSample.selected;Object.assign(filters,beforeSample.filters);beforeSample=null}}
 function action(type,button){
  if(type==='refresh')return refresh()
  if(type==='method')return method()
  if(type==='assign')return assign(+button.dataset.index)
  if(type==='example'&&!sample){beforeSample={selected,filters:{...filters}};sample=example();selected='';Object.assign(filters,{mode:'live',days:0,sort:'netRate'})}
  if(type==='exit')exitExample()
  if(type==='reset')Object.assign(filters,{mode:'live',days:0,include:true})
  if(type==='live'||type==='saved')filters.mode=type
  if(type==='select')selected=shown[+button.dataset.row]?.key
  display()
  if(type==='select')$('anDetail')?.focus?.()
 }
 function init(){
  $('analytics').addEventListener('change',({target:t})=>{
   if(t.id==='anCutoff')GuideForecast.setCutoff(Number(t.value))
   if(t.id==='anDays')filters.days=Number(t.value)
   if(t.id==='anSort')filters.sort=t.value
   if(t.id==='anCurrent')filters.include=t.checked
   if(t.id==='anPins')filters.overrides=t.checked
   display()
   $(t.id)?.focus?.({preventScroll:true})
  })
 }
 return {init,action,guide,display,priceStatus,exitExample,analyze,movement}
})()

