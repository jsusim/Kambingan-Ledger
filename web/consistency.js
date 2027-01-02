'use strict'
const Consistency=(()=>{
 let selected='abyss',maps=25,pool='all'
 const G=GuideForecast
 const pct=x=>x==null?'—':x>0&&x<.001?'<0.1%':x<1&&x>.999?'>99.9%':fmt(x*100,1)+'%'
 const amount=(x,unit='Div/h')=>x==null?'—':fmt(x,2)+' '+unit
 const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0)
 const rare=x=>x.price>=1&&x.category!=='raw'&&x.type!=='sale'&&x.qty>0&&x.qty<=.5
 function inspect(m){
  const items=m.noSample?[]:(m.itemized?.drops||[]).filter(x=>x.original>0&&x.type!=='adjust').sort((a,b)=>b.original-a.original)
  const included=items.filter(x=>!x.omitted)
  const revenue=sum(included,x=>x.original)
  const rareDrops=included.filter(rare)
  const share=xs=>revenue>0?sum(xs,x=>x.original)/revenue:null
  const reliance=share(rareDrops),jackpots=share(included.filter(x=>x.jackpot))
  const variable=rareDrops.filter(x=>x.value>0&&x.maps>=20&&Number.isInteger(x.count)&&x.count>=3)
  const sample=m.noSample?null:m.itemized?.maps
  const estimated=items.some(x=>x.type==='proxy')||m.scenario
  const partial=!!m.itemized?.unpriced.length
  const confidence=!sample?'No counts':estimated||partial||sample<20||m.uncertain?'Limited':sample>=100?'Stronger':'Moderate'
  const rating=reliance==null||m.scenario?'Unrated':reliance>=.5?'Low':reliance>=.25?'Moderate':'Higher'
  return {items,rareDrops,variable,reliance,jackpots,sample,confidence,rating,partial,estimated}
 }
 function trial(m,rows,size){
  if(m.net==null||!rows.length||rows.length>100)return null
  const base=m.net-sum(rows,x=>x.value)
  return {...DryEngine.simulate({maps:size,base,minutes:m.minutes,drops:rows,seed:m.r.id}),base}
 }
 function bar(name,x,color=''){
  const width=Math.max(0,Math.min(100,x*100))
  return `<div class="dryBar ${color}"><span>${esc(name)}</span><div><i style="width:${width}%"></i></div><b>${esc(pct(x))}</b></div>`
 }
 const metric=(label,value,hint,cls='')=>`<div><small>${label}</small><strong class="${cls}">${esc(value)}</strong><small>${esc(hint)}</small></div>`
 function simulator(m,d){
  const id=m.r.id
  const one=d.variable.find(x=>slug(x.name)===pool)
  if(!one)pool='all'
  const xs=one?[one]:d.variable
  const t=trial(m,xs,maps)
  const cause=m.net==null?'Complete the cost, timing or loot split first.':m.config.consistent&&d.rareDrops.some(x=>x.jackpot)?'The jackpot filter removed possible drops. Try With jackpots or add more observed counts.':'No included drop meets the sample requirements yet.'
  const h=m.minutes*maps/60
  return `<section class="panel simPanel">
   <div class="row"><h2>Dry streak simulator</h2>
   <div class="an-mode" role="group" aria-label="Maps to simulate">${[10,25,50,100].map(n=>`<button data-risk="maps" data-n="${n}" aria-pressed="${maps===n}">${n}</button>`).join('')}</div></div>
   <div class="small">${maps} payout maps · ${fmt(h,2)} hours${m.use?' including Grand Mirror setup':''}</div>
   ${t?`<label class="dryPick">Vary these drops<select data-risk-input="pool" id="dryPool"><option value="all">All eligible drops (${d.variable.length})</option>${d.variable.map(x=>`<option value="${slug(x.name)}" ${one===x?'selected':''}>${esc(x.name)}${x.type==='proxy'?' · comparable':''}</option>`).join('')}</select></label>
   <div class="riskCards dryTotals">
    ${metric('Expected profit',amount(t.expected,'Div'),amount(t.expected/h),tone(t.expected))}
    ${metric('Median profit',amount(t.median,'Div'),amount(t.median/h))}
    ${metric('10th percentile',amount(t.p10,'Div'),amount(t.p10/h),tone(t.p10))}
   </div>
   <div class="dryOdds"><div><h3>Chance of reaching</h3>
   ${[20,30,50].map(n=>bar(n+' Div/h',t['above'+n])).join('')}</div>
   <div><h3>Downside over ${maps} maps</h3>
   ${bar('Net loss',t.loss,'down')}${bar('Zero selected drops',t.dry,'down')}
   <p class="small">One selected drop every ${fmt(t.gap,2)} maps on average.</p></div></div>
   <div class="dryFloor">If none drop <b class="${tone(t.base)}">${amount(t.base*60/m.minutes)}</b> · ${amount(t.base*maps,'Div')} net over ${maps} maps</div>
   <p class="small">10,000 simulated batches. Only ${esc(xs.map(x=>x.name+(x.type==='proxy'?' (comparable)':'')).join(', '))} vary. Other income, costs and pace stay fixed. The lower 10% of batches earn about the 10th percentile or less.</p>`:
   `<div class="dryFloor"><b>Odds unavailable</b><p>${cause}</p><p class="small">Add a complete sample with at least 20 maps and 3 observed units of a qualifying item. Totals alone can’t establish drop rates.</p>
    <button class="link" data-estimate="loot" data-farm="${id}">Review drop counts</button></div>`}
   <details><summary>Assumptions and limits</summary><p>Prices and quantities come from the selected forecast. The model draws independent Poisson counts at each observed rate. Eligible items are worth at least 1 Div each, average at most 1 per 2 maps and have at least 3 whole units across 20 or more maps. The model keeps other loot at its mean, including items with too few observations. It does not guess unseen Mirror or Lock rates.</p><p>Setup shares use the same time and expenses as Rankings. Comparable samples can come from other farms. Session counts are net stash changes, which can include trades. Streaks, linked drops, changing prices and uncertain drop rates can make real returns more variable. The odds describe this scenario only.</p></details>
  </section>`
 }
 function display(){
  const rows=G.projections()
  const m=rows.find(x=>x.r.id===selected)||rows[0],d=inspect(m)
  const omitted=d.items.some(x=>x.omitted)
  const cfg=m.config
  return `<div class="riskPage">
   <div class="row rankHead"><div><h2>Consistency analysis</h2><div class="small">See how much profit survives a dry streak.</div></div>
   <div class="hl"><small>${market.checked?esc(market.source||'Market')+' · '+stamp(market.checked):'Reference prices'}</small><button data-estimate="refresh" ${fetching?'disabled':''}>Refresh prices</button></div></div>
   <div class="riskControls"><label>Strategy<select id="riskFarm" data-risk-input="farm">${rows.map(x=>`<option value="${x.r.id}" ${x===m?'selected':''}>${esc(x.r.name)}</option>`).join('')}</select></label>
    ${G.cutoffPicker()}${G.jackpotSwitch()}${G.estimateSwitch()}</div>
   <div class="row riskSub"><small>${esc(m.label)} · ${esc(m.kind)} · ${fmt(m.minutes)} min/map · ${amount(m.cost,'Div/map')}${m.caution?' · Check quote dates':''}</small>
    <div class="hl"><button class="link" data-estimate="loot" data-farm="${m.r.id}">Loot breakdown</button><button class="link" data-estimate="${m.r.id}">Costs &amp; pace</button></div></div>
   <div class="panel riskCards riskHero">
   ${metric('Expected net',amount(m.hourly),cfg.consistent?'Without jackpots':'With jackpots',tone(m.hourly))}
   ${metric('Consistency',d.rating,pct(d.reliance)+' from rare drops',d.rating==='Low'?'gold':'')}
   ${metric('Jackpot share',pct(d.jackpots),G.cutoff()+'+ Div per item')}
   ${metric('Sample confidence',d.confidence,d.sample===1&&m.usingSample?'Per-map estimate':d.sample?d.sample+(d.sample===1?' primary map':' primary maps')+(d.estimated?' · estimated':''):'Total only')}
   </div>
   <div class="riskGrid">${simulator(m,d)}
    <section class="panel riskList"><div class="row"><h2>Included loot</h2><button class="link" data-risk="restore" ${omitted?'':'disabled'}>Restore all</button></div>
    <p class="small">Uncheck an item to remove its gains from this strategy and its ranking. Session records stay unchanged.</p>
    ${d.items.length?`<div class="riskRows">${d.items.map((x,i)=>`<label class="riskItem ${x.omitted||x.excluded?'muted':''}"><input type="checkbox" data-risk-input="loot" id="ri-${i}" value="${slug(x.name)}" ${x.omitted?'':'checked'}>
    <span>${esc(x.name)}<small>${fmt(x.count,2)} in ${fmt(x.maps,0)} maps${x.type==='proxy'?' · comparable':''}${x.omitted?' · omitted':x.jackpot&&cfg.consistent?' · cutoff':x.jackpot?' · jackpot':rare(x)?' · rare':''}</small></span><b>${amount(x.original*60/m.minutes)}</b></label>`).join('')}</div>`:'<p>No individual gains in this sample. Open Loot breakdown to enter counts.</p>'}
    ${d.partial?`<p class="gold small">Unpriced items excluded · ${esc(m.itemized.unpriced.join(', '))}</p>`:''}
    <p class="small">Amounts show the original contribution before exclusions. Losses remain in both views.</p>
    </section></div>
   <details class="panel riskMethod"><summary>How to read consistency and confidence</summary>
    <p>Shares use priced positive farm loot before the jackpot cutoff, after your exclusions. Costs, setup loot, losses and adjustments are outside the denominator. A rare item here is worth at least 1 Div per unit and averages at most one unit per two maps. Raw Divines and grouped sales are outside this category. An item can be both rare and a jackpot.</p>
    <p>Consistency is a reliance rating. Higher means below 25% of income from these rare items, moderate means 25% to under 50%, and low means 50% or more. This measures dependence on rare items, not observed variance.</p>
    <p>Confidence is limited for fewer than 20 primary maps, estimated drops, partial prices or uncertain quotes. At 20 complete maps it becomes moderate and at 100 it becomes stronger. These labels are rules of thumb. Cutoffs apply to Strategies and Analytics. Session reports, Discord and CSV exports always use ${JACKPOT_DIV} Div per item.</p></details>
   </div>`
 }
 function change(t){
  const key=t.dataset.riskInput
  if(key==='loot'){
   const m=G.projections().find(x=>x.r.id===selected)
   const values=new Set(m.config.omitted||[])
   if(t.checked)values.delete(t.value);else values.add(t.value)
   G.omit(selected,[...values])
  }else{
   if(key==='farm'){selected=t.value;pool='all'}
   if(key==='pool')pool=t.value
   StrategyUI.display(true)
  }
  $(t.id)?.focus?.({preventScroll:true})
 }
 function action(b){
  const {risk,id,n}=b.dataset
  if(risk==='open'){
   selected=id;pool='all'
   location.hash=FARM_SECTIONS.consistency.path
   window.scrollTo?.(0,0)
  }
  if(risk==='restore')G.omit(selected,[])
  if(risk==='maps'&&[10,25,50,100].includes(+n)){
   maps=+n;StrategyUI.display(true)
   $('strategies').querySelector?.('[data-risk="maps"][aria-pressed="true"]')?.focus({preventScroll:true})
  }
 }
 return {inspect,trial,display,action,change}
})()
