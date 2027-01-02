'use strict'
// Standard, City and Nuke rows are projections of the actual guide data.
// The separately sourced mainland encounters never enter the forecast engine.
const SetupTable=(()=>{
 const plans=[...ROUTES,...SPECIAL_ROUTES]
 const byId=id=>plans.find(r=>r.id===id)
 const related={
  mainland:['tower','shrine-travel','hideout-beacon'],
  rares:['unstable','no-fog','buried'],boxes:['buried','shrine-travel'],abyss:['abyss-fog','no-fog','nexus','fury'],
  breach:['unstable','stronghold','fortress','colony','king'],lineage:['jade','reservoir','vault','mansion','revisit'],
  castle:['swords','burning','story'],hideouts:['tower','hideout-beacon','shrine-travel','citadels','halls','nexus','fury']
 }
 const buys={
  'abyss-fog':['omenSet','clearSkies'],'no-fog':['omenSet'],unstable:['besieged','unstableSet'],
  'shrine-travel':['shrineOverseer','shrineIrradiated'],stronghold:['shrineOverseer','shrineIrradiated'],
  citadels:['scouting','citadelExtra'],tower:['project'],swords:['warIrradiated'],story:['warIrradiated'],buried:['boxSet'],
  jade:['forest','bossSet'],reservoir:['forest','bossSet'],vault:['forest','bossSet'],
  mansion:['forest','bossSet'],revisit:['visions','forest','bossSet']
 }
 const rollName=(k,o)=>o.name||o.type
 function wayLinks(id,compact=false){
  const preset=Community.preset(id)
  if(!preset)return ''
  return `<div class="stStoneLinks${compact?' compact':''}">
   <a class="stStoneBuy" href="${esc(preset.target)}" rel="noopener noreferrer" target="_blank">${compact?'Find waystones':'Find waystones on PoE 2 Trade'} ↗</a>
   <small>${esc(preset.summary)}</small>${GuideUpdates.stoneInfo(preset)}
   <a href="${esc(preset.base)}" rel="noopener noreferrer" target="_blank">${esc(preset.tier)} · any roll ↗</a>
   ${compact?'':'<small>Check each penalty and the final slot count. Use the broader search if listings are scarce. Enter the actual purchase price in Costs &amp; pace.</small>'}
   </div>${WaystoneNotes.detail(id,compact)}${id==='mainland'?`<b>Tower stones</b>${wayLinks('tower',true)}`:''}`
 }
 const full=o=>o.uses+'/'+o.uses
 const optional=(k,flag)=>flag||k==='forest'
 const unique={
  overrun:'Adds 14–18 Abysses. The map is overrun by the Abyssal.',
  forest:'Confirm “Map also counts as a Forest Map” on the identified tablet.'
 }
 const masterNote='For Deadly map bosses, use the general Lineage bonus only. With Forest Mastery → Lineage Gems active, target a level 75+ Forest. Use a Forest tablet only if the map lacks that tag. Otherwise use an Overseer or leave the slot empty.'
 const external=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
 const refList=pairs=>pairs.map(([label,url])=>external(url,label)).join(' · ')
 const sourceFor=r=>r.refs.map(i=>ENCOUNTER_REFS[i])
 function planModel(r){
  const revised=Community.revise(r,GuideSync.notes(r.id)),notes=revised.notes,mods=[],slots=[]
  r=revised.r
  for(const [count,k,flag] of r.slots){
   const item=SHOP[k],name=rollName(k,item),opt=optional(k,flag)
   slots.push((opt?'Optional · ':'')+count+'× '+name+' · '+full(item))
   mods.push(['small','',count+'× '+name+(opt?' (optional)':'')])
   if(item.name)mods.push(['roll',name,unique[k]])
   for(const f of item.rolls)mods.push(['roll',f.affix,(f.min===f.range?f.min:f.min+'+')+' '+f.label])
  }
  if(r.id==='grand-chests')mods.push(['small','','Optional travel maps only'],['roll','','One Expedition and one Abyss Tablet on ordinary connectors. Leave island slots empty.'])
  if(r.id==='city-mixed')mods.push(['roll','Per Exiled tablet','Also target one of rare count, monster rarity, effectiveness, item rarity or a random map modifier.'])
  if(r.id==='mainland'){
   slots.push('Travel · No tablets','Tower · Optional The Grand Project · 1/1')
   mods.push(['roll','The Grand Project','Grants access to nearby maps on Tower completion. Use one safe modifier on the tower waystone to open a slot.'])
  }
  if(r.id==='castle')slots.unshift('Battle slots empty. Optional tablet for resupply only.')
  if(r.id==='hideouts')slots.unshift('No tablet required on basic marked maps.')
  if(r.id==='lineage')slots.push('Check Forest Mastery and biome first.')
  return {id:r.id,plan:true,name:r.title||r.name,group:r.tab==='catalysts'?'City Breach':r.tab==='grand'?'Grand Expedition':r.tab==='city'?'200% Deli City':r.tab==='nuke'?'Nuke zone':'Standard',
    goal:notes.goal,slots,mods,stone:r.stone,targets:notes.targets,master:r.master,focus:r.nodes[0],
    picks:r.nodes.join(' · '),actions:r.kit,refs:[...new Set([...r.refs,'masters','stones','tablets'])].map(k=>GUIDE_LINKS[k]),
    tags:[r.name,r.style,r.rolls,r.avoid,r.tip,...r.steps,...r.atlas||[],...Object.values(notes)].join(' ')}
 }
 const getRows=()=>[...plans.map(planModel),...ENCOUNTERS]
 const modList=r=>r.mods.map(([kind,name,line])=>kind==='small'?`<div class="stSmall">${esc(line)}</div>`:
  `<div class="stMod">${name?'<b>'+esc(name)+'</b> · ':''}${esc(line)}</div>`).join('')
 const pill=s=>`<span class="stSlot">${esc(s)}</span>`
 const tradeList=r=>{
  const keys=r.id==='mainland'?['project']:r.plan?[...byId(r.id).slots.map(x=>x[1]),...(r.id==='grand-chests'?['connectorDig','connectorAbyss']:[])]:buys[r.id]||[]
  if(!keys.length)return ''
  let check=''
  if(r.id==='grand-chests')check='Expedition and Abyss Tablets are optional on ordinary travel maps only.'
  if(keys.includes('forest'))check='Check the Forest line before buying Mastered Domain.'
  if(keys.includes('shrineOverseer'))check='Check +2 Shrines on each Overseer and +1 on Irradiated manually. The filters cover rare count and effectiveness.'
  if(keys.includes('warIrradiated'))check='Check +2–3 Rare Chests and +1 Shrine manually. Filters cover item rarity and waystones.'
  if(keys.includes('besieged'))check='Check the unique for +5 rares when stabilised.'
  if(keys.includes('clearSkies'))check='Check the unique for reduced Deliriousness to Players.'
  return `<details class="stTrades"><summary>Trade links</summary>${keys.map(k=>{
   const o=SHOP[k]
   return `<div>${external(o.target,rollName(k,o)+' · '+full(o))}${o.rolls.length?'<small>'+o.rolls.map(f=>esc(f.affix)+' '+esc(f.min)+(f.range===f.min?'':'+')).join(' · ')+'</small>':''}
    ${o.exileOnly?external(o.exileOnly,'+1 Exile only'):external(o.base,'Any roll')}</div>`
  }).join('')}${check?'<p>'+esc(check)+'</p>':''}</details>`
 }
 const details=(name,body)=>`<details><summary>${esc(name)}</summary>${body}</details>`
 function cells(r){
  const plan=r.plan&&byId(r.id),notes=plan&&GuideSync.notes(r.id)
  return [
   `<div class="stKicker">${esc(r.group)}</div><strong>${esc(r.name)}</strong><p>${esc(r.goal)}</p>
    ${plan?`<button class="link" data-plan="${r.id}">Full guide →</button>`:`<button class="link" data-encounter="${r.id}">View setup</button>`}`,
   r.slots.map(pill).join('')+tradeList(r),
   modList(r)+(plan?details('Buying priorities',esc(notes.priority)):''),
   `<strong>${esc(r.stone)}</strong><p>${esc(r.targets)}</p>`+wayLinks(r.id,true)+(plan?details('Avoid',esc(plan.avoid)):''),
   `<strong>${esc(r.master)}</strong><p>${esc(r.focus)}</p>`+details('Passives',esc(r.picks)+(plan?'<p>'+esc(notes.atlas)+'</p>':r.group==='Lineage'?'<p>'+esc(masterNote)+'</p>':'')),
   esc(r.actions)+(plan?details('Run order','<ol>'+plan.steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>'+esc(notes.check)):'')+
   details('Sources',refList(plan?r.refs:sourceFor(r)))
  ]
 }
 const headers=['Encounter','Tablet setup','Modifiers to buy','Waystone','Atlas Master','Materials & actions']
 function encounter(id){
  const r=ENCOUNTERS.find(row=>row.id===id)
  if(!r)return
  const c=cells(r)
  show(r.name,`<div class="stDetail"><span class="stKicker">${esc(r.group)} · Mainland reference</span><h2>${esc(r.goal)}</h2>
    ${r.group==='Lineage'?'<p class="stInfo">'+esc(masterNote)+'</p>':''}
    <div class="stPair"><section><h3>Tablet setup</h3>${c[1]}</section><section><h3>Waystone</h3>${c[3]}</section></div>
    <section><h3>Modifiers to buy</h3>${c[2]}</section>
    <section><h3>Atlas Master · ${esc(r.master)}</h3>${esc(r.picks)}</section>
    <section><h3>Materials &amp; actions</h3>${c[5]}</section>
    <p class="small">Patch 1.0.1 reference. Check the Map Device for requirements. These choices do not change the strategy forecast.</p></div>`,true)
 }
 function briefing(r){
  const n=GuideSync.notes(r.id),review=GuideSync.status(),rows=(related[r.id]||[]).map(id=>ENCOUNTERS.find(x=>x.id===id))
  return `<section class="stBrief">
   <div class="row"><strong>Before you open the map</strong><a href="#strategies/setups">Compare setups →</a></div>
   <p>${esc(n.prep)}</p>
   <p class="small">${review.source} route notes · Revision ${review.revision} · ${esc(review.date)}${review.blocked?' · Check game patch before using these notes.':''}</p>
   <div class="stBriefActions"><button data-provisions="${r.id}">Plan supplies</button><button class="link" data-basics="slots">Waystone &amp; tablet crafting</button></div>
   ${r.id==='abyss'?'<div class="stRelated"><span class="stSmall">Compare Abyss variants</span><button data-plan="abyss-cleansed">Cleansed · Fracturing Orbs</button><button data-plan="abyss-mirrors">Ordinary fog · Fracturing Mirrors</button></div>':r.id==='breach'?'<div class="stRelated"><button data-plan="city-catalysts">City Breach · Catalysts</button><button data-plan="city-catalysts-budget">Budget Catalysts</button></div>':''}
   ${rows.length?`<div class="stRelated"><div class="stSmall">${r.id==='lineage'?'Lineage boss setups':'Related mainland encounters'} · separate from the estimate</div>
   ${rows.map(x=>`<button data-encounter="${x.id}">${esc(x.name)}</button>`).join('')}</div>`:''}
   </section>`
 }
 function stock(r,maps){
  if(r.id==='mainland')return `<ul class="stStock">
   <li><b>${maps}× white T15 including towers</b><br>Each optional T16 replaces one T15.${wayLinks(r.id,true)}</li>
   <li><b>Optional tower shortcut</b><br>For each shortcut, pack one Orb of Transmutation and one ${external(SHOP.project.target,'The Grand Project · 1/1')}. Check for a safe roll and an open tablet slot before use.</li></ul>
   <p class="stInfo">Example for ten maps with two towers and one shortcut · 8 travel T15s, 2 tower T15s, 1 Transmutation and 1 tablet.</p>`
  const lines=r.slots.map(([count,k,flag])=>{
   const item=SHOP[k],quantity=count*Math.ceil(maps/item.uses)
   return `<li><b>${quantity}× ${esc(rollName(k,item))}</b> · ${full(item)}${optional(k,flag)?' · optional':''}<br>
    <span>${count} slot${count>1?'s':''} · ${item.rolls.length?item.rolls.map(f=>esc(f.affix)+' '+esc(f.min)+(f.min===f.range?'':'+')).join(' · '):esc(unique[k])}</span>
    ${external(item.target,'Trade')}</li>`
  })
  const optionalNote=r.id==='castle'?'Count resupply maps separately. Multiply the optional tablet by travel maps only. Use the army panel for actual supply costs.':
    r.id==='hideouts'?'Count each marked or travel map separately. Optional sustain tablets are for eligible travel maps only.':
    r.id==='lineage'?'Budget two tablets for a 3–5 mod stone. Replace one Overseer with Mastered Domain when needed. Use the full set only on a six-mod map with three slots.':
    r.tab==='catalysts'?'Count payout Cities only. Add the travel stones and time between Cities separately.':r.tab==='grand'?'The batch counts islands. Add crossings and paid reveals separately. The timed chain used 22 crossings and 10 books for 45 islands.':r.id==='grand-mirror'?'These are outer setup maps only. Stop when the bank hits 200%.':r.tab?'Count Grand Mirror setup maps separately when using fog. Open its guide to pack outer maps.':''
  return `<ul class="stStock"><li><b>${maps}× eligible waystone${maps===1?'':'s'}</b><br>${esc(r.stone)}${wayLinks(r.id,true)}</li>${lines.join('')}</ul>
   <p>${esc(r.kit)}</p>${optionalNote?'<p class="stInfo">'+esc(optionalNote)+'</p>':''}
   <p class="small">Pack whole tablets for each slot, starting at full uses. Optional rows assume use on every eligible map. Allow extra stones for failed rolls. This list leaves your cost settings unchanged.</p>`
 }
 function provisions(id){
  const r=byId(id)
  if(!r)return
  const sizes=id==='grand-mirror'?[1,2]:[1,5,10,20,50,100],size=id==='grand-mirror'?2:10
  show('Plan supplies',`<div class="stDetail"><h3>${esc(r.name)}</h3>
   <label>Maps to prepare<select id="stMaps">${sizes.map(n=>'<option '+(n===size?'selected':'')+' value="'+n+'">'+n+(n===1?' map':' maps')+'</option>').join('')}</select></label>
   <div id="stPack" aria-live="polite">${stock(r,size)}</div></div>`)
  $('stMaps').onchange=e=>{const n=Number(e.target.value);if(sizes.includes(n))$('stPack').innerHTML=stock(r,n)}
 }
 const basics={
  slots:['Waystones & tablet crafting',`
   <p>Count the explicit modifiers on the waystone. Insert it in the Map Device and check the available tablet slots before buying a set.</p>
   <div class="stSlots">${['0','1–2','3–5','6+'].map((mods,i)=>`<div>${mods} mods<b>${i} slot${i===1?'':'s'}</b></div>`).join('')}</div>
   <p>Special maps can lock slots. On an eligible level 75+ City, choosing the fourth tablet after the Burning Monolith reduces explicit tablet effect by 25%.</p>
   <h3>Roll a six-mod T15</h3><ol><li>Use an Orb of Alchemy on a normal T15. Inspect the modifiers.</li>
   <li>If there are four safe mods, add up to two Exalted Orbs, one at a time. Check each new penalty. Avoid stacking damage, critical hits and reduced recovery if your build struggles.</li>
   <li>Use a Vaal Orb only if your plan calls for corruption or you can spare the stone. Recheck tier, modifier count, map restrictions and survivability before opening.</li></ol>
   <h3>Roll or buy tablets</h3><p>Check Environment of the Exceptional and Divine Power before crafting four-mod tablets. A rare can have two prefixes and two suffixes. Buy the main roll first, then upgrade as your budget allows.</p>
   <p>Trade links require full uses. “Any roll” keeps the use filter and broadens modifier and seller filters. Inspect the actual item before paying.</p>`],
  masters:['Atlas Masters & Lineage',`
   <p>Pick one active master before opening the map. Use the four passives in each setup as points become available.</p>
   <h3>Doryani · Travel</h3><p>Take Hidden Patterns, Evolutionary Pressure and Improved Calibration. Choose Stitch the Flesh for a revival where allowed, or Disengaged Safeties for Irradiation on a map that lacks it.</p>
   <h3>Hilda · Rare packs</h3><p>Breeding Season adds rare monsters. Ancient Inscriptions rewards different tablet types. Clear packs before the boss for Soul Eaters.</p>
   <h3>Jado · Anomalies</h3><p>Use In the Wrong Hands, Unforeseen Threats and Partial Translations. Completing all four Anomalies unlocks Untold Histories for 35% increased Lineage chance. These are Deadly map bosses. The separate Pinnacle bonus does not apply.</p>
   <p>After the Burning Monolith, choose Lineage Gems on Forest Mastery for 60% increased chance in eligible Forests. Divine Power from the Precursor Fortress Pinnacle boss adds a 15% chance for another support from a different Anomaly at area level 75+.</p>
   <p>Boss quantity and rarity improve general loot. Do not assume a bonus to any specific support.</p>`],
  reserve:['Stock for 20 mainland maps',`
   <p>Example for the <b>Abyss + Clear Skies</b> route with ordinary fog. Adjust optional reserves for the detours you actually plan to run.</p>
   <ul class="stStock"><li><b>20 safe T15s</b> · six explicit mods each. If each Alchemy gives four usable mods, budget 20 Alchemies and 40 Exalts plus spares.</li>
    <li><b>4× rare Abyss · 10/10</b> for two slots, plus <b>4× Clear Skies · 5/5</b> for the third.</li>
    <li><b>Travel spares</b> · 15 T15s, 5 high waystone drop chance T15s and 10 white T15s for basic marked maps.</li>
    <li><b>Optional tablets</b> · 2 shrine Overseers, 1 shrine Irradiated, 3 war Irradiated, 3 boss Overseers and up to 5 identified Forest tablets if needed.</li>
    <li><b>Access items</b> · Carry 1–2 Breachstones or An Audience with the King. Reserve 5 each for repeated reveals.</li>
    <li><b>War detours</b> · Allow 40–60k War Supplies and 100k gold as a buffer. Confirm troop costs and displayed requirements.</li></ul>
    <p class="small">These are suggested supplies, independent of the priced Abyss &amp; Depths guide. That route uses three Abyss tablets.</p>`]
 }
 function help(k){
  if(!Object.hasOwn(basics,k))return
  const [title,body]=basics[k]
  show(title,`<div class="stDetail">${body}<div class="small sep">${refList([GUIDE_LINKS.stones,GUIDE_LINKS.tablets,GUIDE_LINKS.masters,GUIDE_LINKS.passives,ENCOUNTER_REFS[0]])}</div></div>`)
 }
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
 let group='All',query='',cache
 const catalogue=()=>cache||=getRows().map(row=>({row,index:norm(JSON.stringify(Object.values(row)))}))
 const groups=()=>['All',...new Set(catalogue().map(x=>x.row.group))]
 function matches(g,q){
  const words=norm(q).split(' ')
  return catalogue().filter(x=>(g==='All'||g===x.row.group)&&words.every(w=>x.index.includes(w))).map(x=>x.row)
 }
 function table(rows){
  if(!rows.length)return '<p class="stNone">No matching setup. Try another modifier or clear the filters.</p>'
  return `<table aria-label="Strategy setups"><thead><tr>${headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr class="${r.plan?'stPlan':'stRef'}">${cells(r).map((cell,i)=>i?`<td data-label="${esc(headers[i])}">${cell}</td>`:`<th scope="row">${cell}</th>`).join('')}</tr>`).join('')}</tbody></table>`
 }
 const count=n=>n+' of '+catalogue().length+' setups'
 function display(){
  const rows=matches(group,query)
  return `<div class="stPage">
   <div class="stIntro"><div><div class="eyebrow">Conquerors of Wraeclast · 1.0.1</div><h2>Tablet &amp; waystone setups</h2>
   <p>Compare 22 guides, including Grand Mirror prep, and 23 mainland encounters. Gold names identify modifiers. Targets apply to each tablet before Atlas effects.</p></div>
   <div class="stTools"><button data-basics="slots">Waystones &amp; crafting</button><button data-basics="masters">Masters &amp; Lineage</button><button data-basics="reserve">20-map supplies</button></div></div>
   <div class="stSearch"><input id="stQuery" aria-label="Search setups" placeholder="Search encounters, modifiers, drops or passives" type="search" value="${esc(query)}">
    <label>Group<select id="stGroup">${groups().map(g=>`<option${group===g?' selected':''}>${esc(g)}</option>`).join('')}</select></label>
    <span id="stCount" aria-live="polite">${count(rows.length)}</span><button class="link" data-st-clear="yes">Clear</button></div>
   <p class="small">The numbers below each waystone link show the search filters. Check penalties and slots before buying. “Any roll” keeps the tier range and includes offline sellers. Reference variants leave rankings unchanged.</p>
   <div id="stResults">${table(rows)}</div></div>`
 }
 function filter(clear=false){
  const input=$('stQuery'),g=$('stGroup')
  if(clear){input.value='';g.value='All'}
  query=input.value;group=g.value
  const rows=matches(group,query)
  $('stCount').textContent=count(rows.length)
  $('stResults').innerHTML=table(rows)
  if(clear)input.focus?.()
 }
 return {display,filter,briefing,encounter,provisions,help,stock,matches,wayLinks}
})()
