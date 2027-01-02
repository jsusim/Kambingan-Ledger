'use strict'
const StrategyUI=(()=>{
 let cfg={},section='standard',lastView='',lastMarket=null
 const selected={}
 const fogPath='#strategies/city/grand-mirror'
 const rushPath='#strategies/mainland'
 const sectionFor=hash=>hash===rushPath?'standard':hash===fogPath?'city':Object.keys(FARM_SECTIONS).find(k=>FARM_SECTIONS[k].path===hash)
 const syncSection=()=>{
  section=sectionFor(location.hash)||'standard'
  if(location.hash===rushPath)selected.standard='mainland'
  else if(section==='standard'&&selected.standard==='mainland')delete selected.standard
  if(location.hash===fogPath)selected.city='grand-mirror'
  else if(section==='city'&&selected.city==='grand-mirror')delete selected.city
 }
 const fragment=()=>section==='standard'&&selected.standard==='mainland'?rushPath:section==='city'&&selected.city==='grand-mirror'?fogPath:FARM_SECTIONS[section].path
 const routeBy=id=>ROUTES.find(r=>r.id===id)||SPECIAL_ROUTES.find(r=>r.id===id)
 const refs=ids=>[...new Set(ids)].map(id=>{let [name,url]=GUIDE_LINKS[id];return external(url,name)}).join(' · ')
 function external(url,label,cls=''){return `<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)}</a>`}
 function profileLink(url){try{return BuildFit.urlOf(url)}catch{return ''}}
 function summary(stats){
  return Object.entries(stats||{}).filter(([k])=>Object.hasOwn(BuildFit.labels,k)).map(([k,val])=>`<span class="tag">${BuildFit.labels[k]} <b>${typeof val==='number'?fmt(val,1):esc(val)}${['crit','move','fire','cold','lightning','chaos'].includes(k)?'%':''}</b></span>`).join('')
 }
 function opt(key,label,items,cur){
  return `<label>${label}<select id="fit-${key}" data-fit="${key}">${Object.entries(items).map(([v,name])=>`<option value="${v}" ${v===cur?'selected':''}>${name}</option>`).join('')}</select></label>`
 }
 function buildDialog(){
  let draft=cfg.stats||null,prior=cfg.url||'',original=draft
  show('Personalise strategies',`<div class="profileEditor"><h3>Link a poe.ninja build</h3>
  <p>The link opens your character page. To analyse the build, also paste its PoB 2 export or visible stat lines. <a href="https://poe.ninja/docs/api" target="_blank" rel="noreferrer">poe.ninja limits profile access</a>.</p>
  <label>PoE 2 profile or build link<input id="buildLink" type="url" placeholder="https://poe.ninja/poe2/profile/…" autocomplete="off" value="${esc(prior)}"></label>
  <div class="row buildActions"><span class="small" id="linkNote"></span><span id="profileOpen"></span></div>
  <label>Build data<textarea id="pasteBuild" rows="3" placeholder="On poe.ninja, use Copy PoB code. You can also paste lines like Level 90, Movement Speed 38% and Fire Resistance 75%."></textarea></label>
  <div class="row padtop"><button id="parseBuild">Read build</button><button class="link" id="removeStats">Clear stats</button></div>
  <div class="notice error" role="alert" id="parseError"></div><div class="chips" id="statCards"></div>
  <h3 class="sep">Playstyle</h3><p>Use your actual performance to override estimates. These choices work without a profile.</p>
  <div class="fitGrid">
  ${opt('pace','Pack clearing',{auto:'Use build if available',fast:'Fast, wide coverage',slow:'Steady, small pulls'},cfg.pace)}
  ${opt('boss','Boss kills',{auto:'Use build if available',fast:'Fast and reliable',slow:'Often slow'},cfg.boss)}
  ${opt('safety','Survival',{auto:'Use build if available',strong:'Comfortable in dense packs',fragile:'Need safer maps'},cfg.safety)}
  </div>
  <p class="small sep">This PC stores your link, selected stats and preferences. The original export is discarded when you close this form. Import again after gear changes.</p>
  <div class="btnrow"><button id="resetFit">Use defaults</button><button id="applyFit" class="primary">Save & recommend</button></div></div>`)
  const status=()=>{
   let u=profileLink($('buildLink').value)
   $('profileOpen').innerHTML=u?external(u,'Open profile or build'):''
   $('linkNote').textContent=$('buildLink').value.trim()&&!u?'Check the address.':u&&!draft?'Link ready · Stats needed for build analysis.':u?'Profile linked to this draft.':'Profile link optional.'
   $('statCards').innerHTML=summary(draft)
   $('removeStats').hidden=!draft
  }
  $('buildLink').oninput=()=>{
    const input=profileLink($('buildLink').value)
    if(input!==prior&&original===draft)draft=null
    status()
  }
  $('removeStats').onclick=()=>{draft=null;$('pasteBuild').value='';$('parseError').textContent='';status()}
  let pending=false
  const read=async()=>{
   if(pending)return false
   const el=$('pasteBuild'),msg=$('parseError')
   pending=true;$('parseBuild').disabled=true;$('applyFit').disabled=true
   try{
    const result=await BuildFit.parse(el.value)
    if(!el.isConnected)return false
    draft=result;el.value='';msg.textContent='';status();return true
   }catch(err){msg.textContent=err.message;return false}
   finally{pending=false;if(el.isConnected){$('parseBuild').disabled=false;$('applyFit').disabled=false}}
  }
  $('parseBuild').onclick=read
  $('applyFit').onclick=async()=>{
   let url
   try{url=BuildFit.urlOf($('buildLink').value)}
   catch(err){$('parseError').textContent=err.message;$('buildLink').focus();return}
   if($('pasteBuild').value.trim()&&!(await read()))return
   cfg={...cfg,url,stats:draft,pace:$('fit-pace').value,boss:$('fit-boss').value,safety:$('fit-safety').value}
   savePrefs();closeModal();toast(draft?'Build stats applied':url?'Link saved. Add stats for build analysis.':'Playstyle saved')
  }
  $('resetFit').onclick=()=>{cfg={};savePrefs();closeModal();toast('Default recommendations restored')}
  status()
 }
 function runSummary(id){
  const g=StrategyAnalytics.guide(id)
  return g?`${fmt(g.netRate)} div/h · ${g.count} ${g.count===1?'run':'runs'}${g.active?' · includes current':''}`:''
 }
 function tradeRows(r){
  if(r.id==='mainland')return `<div class="shopRow"><div class="piece" aria-hidden="true">${icon('mainland')}</div>
   <div class="shopText"><strong>The Grand Project · 1/1</strong><span class="opt">Optional · Tower only</span>
   <div class="gold small">Unique Irradiated Tablet · Use on a Precursor Tower with at least one explicit waystone modifier.</div></div>
   <div class="buyGroup">${external(SHOP.project.target,'Find unique','buy')}${external(SHOP.project.base,'All sellers','widen')}</div></div>`
  return r.slots.map(([count,k,optional])=>{
   const o=SHOP[k]
   const uniqueNote=k==='overrun'?'Abyss Tablet · Single use. Adds 14–18 Abysses and makes the map overrun by the Abyssal.':'Irradiated Tablet · Check “Map also counts as a Forest Map” manually.'
   return `<div class="shopRow">
    <div class="piece" aria-hidden="true"><svg viewBox="0 0 32 40" width="24" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m16 1 12 8v22l-12 8L4 31V9Z"/><path d="m16 6 8 6v16l-8 6-8-6V12Z" opacity=".6"/><path d="m16 11 6 9-6 9-6-9Z" fill="currentColor" fill-opacity=".17"/><path d="M16 11v18M10 20h12"/></svg></div>
    <div class="shopText"><strong>${count}× ${esc(o.name||o.type)} · ${o.uses}/${o.uses}</strong>${optional||k==='forest'?'<span class="opt">Optional</span>':''}
    ${o.name?'<div class="gold small">'+uniqueNote+'</div>':o.rolls.map(f=>`<div class="roll"><strong class="affixName">${esc(f.affix)}</strong> · <b>${f.range===f.min?f.min:f.min+'+'}</b> ${esc(f.label)} ${f.range===f.min?'':`<span>${esc(f.range)}</span>`}</div>`).join('')}</div>
    <div class="buyGroup">${external(o.target,o.name?'Find unique':'Buy on PoE 2 Trade','buy')}${o.exileOnly?external(o.exileOnly,'+1 Exile only','widen'):external(o.base,o.name?'All sellers':'Any roll','widen')}</div></div>`
  }).join('')
 }
 function runStart(route){
  if(!route)return
  if(data.s.strategy===route.id&&data.s.frames.length===0){page='session';render();return}
  newSession(route)
 }
 const drawings={
  ai:'M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22',
  community:'M2 17a7 7 0 0 1 14 0v3H2z M9 4a4 4 0 1 0 .1 0 M16 4a3.5 3.5 0 0 1 0 7 M17 13q5 0 5 6h-3',
  setups:'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11M15 9v11',
  alerts:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 20a2.3 2.3 0 0 0 4 0M12 1v2',
  consistency:'M3 12h4l3-8 4 16 3-8h4',
  rankings:'M3 20h18M4 16h3v-5H4zM10 16h4V4h-4zM17 16h3V8h-3z',
  standard:'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4ZM12 6v15M7 9h2m6 0h2M7 13h2m6 0h2',
  city:'M2 21h20M4 21V9l3 2V5l5-3 5 3v6l3-2v12M9 21v-6l3-2 3 2v6m-3-15v3',
  nuke:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 5a7 7 0 1 0 .01 0M12 9l3 3-3 3-3-3Z',
  expedition:'M4 5l15 15m-1-16L5 18m-2-2 4 4m9-18 4 4M4 11l-2-6 3-3 6 2m3 16 6-6',

  rares:'M4 6l6 3 2-6 2 6 6-3-2 10-6 5-6-5Z M8 12l2 2m6-2-2 2',
  abyss:'M14 2 8 10l4 1-3 11 8-13-4 1Z M6 5 2 12l4 6 M18 5l4 7-4 6',
  boxes:'M3 10V8q0-4 4-4h10q4 0 4 4v2m-18 0h18v10H3Zm6 0h6v5H9ZM7 4v6m10-6v6',
  breach:'M9 3a10 10 0 0 0-1 18m7-18a10 10 0 0 1 1 18M14 5l-6 7h8l-6 7',
  lineage:'M12 2 3 9l9 13 9-13Z M3 9h18M8 9l4-7 4 7-4 13Z',
  mainland:'M12 2a10 10 0 1 0 .01 0M17 7l-3 7-7 3 3-7zM12 12h.01',
  hideouts:'M2 11l10-8 10 8M5 10v11h5v-7h4v7h5V10',
  castle:'M3 3v6l2 2v10h14V11l2-2V3h-4v3h-3V3h-4v3H7V3ZM10 21v-5a2 2 0 0 1 4 0v5'}
 const icon=(id,size=24)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.5" fill="none"><path d="${drawings[id]}"/></svg>`

 // All rune orders describe a single offered Runeshape. The blast order
 // below instead compares whole Remnants and their highlighted carry.
 const divine=['Death','Soul','Power','Life','Vision','Celestial','Toxic','Prismatic','Tidal']
 const runeRecipes=[
  ['1 Divine Orb',divine.slice(0,4)],['2 Divine Orbs',divine.slice(0,5)],
  ['3 Divine Orbs',divine.slice(0,6)],['10 Divine Orbs',divine],
  ['Perfect Flux',['Wisdom','Opulent','Oath','Life','Power','Time','Celestial','Lightning']],
  ['Mirror of Kalandra',['Power','Opulent','Time','Oath','Death','Soul','Bond','Earth','Stone']],
  ['Hinekora’s Lock',['Opulent','Power','Ward','Rebirth','Bond','Life','Time','Death','Bond']]
 ]
 let recipeFilter='all'
 function runeshapes(which){
  const rows=runeRecipes.filter(([,r])=>which==='all'||String(r.length)===which)
  return rows.map(([reward,runes])=>`<div class="geRecipe">
   <div><b>${reward}</b><small>${runes.length} slots · ${runes.length-1} waves</small></div>
   <div class="geRunes">${runes.map((name,i)=>`<span><i>${i+1}</i>${name}</span>`).join('')}</div></div>`).join('')
 }
 function islands(r){
  const chain=r.id==='grand-chain'
  const path=chain?[
   ['Scout','Mark your best 7–9 slot finish before you spend a charge.'],
   ['Open','Take a gold-framed Opulent, even on a short recipe.'],
   ['Build','Link Power, then a new Death or Bond. Fill gaps with flags.'],
   ['Finish','Hit the longest safe Remnants with every carry active.']
  ]:[
   ['Scout','Find gold currency icons, then count how many are close together.'],
   ['Cover','Place for explosive range and reach the densest cluster first.'],
   ['Collect','Fit a nearby guaranteed reward if it costs little time.'],
   ['Move on','Open the chests. Skip isolated packs and slow side areas.']
  ]
  return `<section class="panel geGuide" aria-label="Grand Expedition field guide">
   <div class="eyebrow">${chain?'Timed run · 127% character rarity':'Low cost · two Logbooks and two free reveals'}</div>
   <h2>${chain?'Reported 44.9 Div/h before rerolls':'23 raw Divines in just over five hours'}</h2>
   <p>${chain?'efrything recorded 411.5 Div in loot over about 7 h 15 min, including one Perfect Flux. Subtract 68 Div for tablets, 17 for waystones and 1 for books. The 45 islands and 22 crossings share that clock. Total Liquid Verisium spend is unknown. The live estimate below reprices only itemised drops.':'A chest run also found one Perfect Flux. The player did not report map count or total waystone and Alchemy costs. Use this as a low-spend route and time your own islands before comparing net returns.'}</p>
   <div class="geFlow">${path.map(([label,p],i)=>`<div><b>${i+1} · ${label}</b><p>${p}</p></div>`).join('')}</div>
   <details ${chain?'':'open'}><summary>Choose the island and the rolls</summary>
    <p><b>Before spending a Logbook</b> · Look for three rumours and a short path between flame icons. Check the region preview for the best overlap. A single useful island close by may beat two separated by long crossings.</p>
    <div class="gePairs">
     <div><b>Runic chains</b><p><strong>Fallen stars…</strong> leads to Moor of Fallen Skies. Look for all Remnants at 5, 6 or 7 minimum slots. Next, prefer an extra 7–9 slot Remnant, 1–3 additional Remnants or duplicated Runic Monsters. Save an all-seven island until you can finish long waves.</p></div>
     <div><b>Currency chests</b><p>Look for 15–25% chance of double items in excavated chests, 8–16 extra chest markers, then 25–50% explosive radius, placement range or additional explosives. Gold marks a rarer reward. Check the currency symbol as well.</p></div>
    </div>
    <p><b>Other good stops</b> · Sulphite! leads to Scorched Cay for rarity. Endless Cliffs leads to Craggy Peninsula for rarity and Rogue Exiles. At Unknown ruins… in Exhumed Ruins, hit all three marked leylines to reveal another region for free. Take the detour only if the reveal saves time.</p>
    <p><b>Skip for this farm</b> · All That Glitters targets gold. Almost Paradise targets XP. Save boss rumours for quest progress or a separate boss run.</p>
    <p class="small">${refs(['seaRoute','islandMods','islandPaths'])}</p>
   </details>
   <details ${chain?'open':''}><summary>Rune chaining · a worked blast order</summary>
    <p>${chain?'':'Switch Double or Nothing back to adding modifiers before trying this. '}Scout with all your charges available, usually 15 or more. Open each Remnant and inspect the reward, slot count and <strong>gold border</strong>. A purple rune alone does not tell you what carries forward.</p>
    <ol class="routeSteps">
     <li><b>Anchor the end.</b> Mark the biggest safe Remnants and any valuable guaranteed reward. Work backwards to a reachable opening. Plan around the placement range, then lay explosives from the detonator outwards.</li>
     <li><b>Start with value that spreads.</b> For example, take a four-slot Remnant with framed Opulent before a seven-slot one with an unframed Opulent. The first improves later monster drops. The second benefits from what you already built.</li>
     <li><b>Add a new effect.</b> Connect a five-slot framed Power to strengthen other modifiers, then framed Death for merges or Bond for rare modifier transfers. Each distinct carry matters. A second identical carry adds no extra stack. Time can return monsters at higher rarity, Oath adds allies and Rebirth can add kills at the cost of time.</li>
     <li><b>Spend the build-up.</b> Put the seven-slot Remnant next, then an eight or nine. Cover double red flags and reward markers on the way. Effects start with the triggering blast and continue forward. If two Remnants overlap, separate the key opener from the payoff so the order is clear.</li>
     <li><b>Check the last charge.</b> Confirm every intended marker is highlighted, especially guaranteed rewards. Reposition wasted blasts before firing. Return to the detonator, clear waves and backtrack for unopened chests.</li>
    </ol>
    <div class="geNote"><b>Why the order pays</b><p>Wave one uses inscriptions 1 and 2. Each later inscription adds a wave and a modifier from left to right. Seven slots give six waves. Gaining Traction adds 50% monster rarity per completed Remnant. With the quantity option on Calculated Investment, ten active Runic Modifiers grant 10% increased monster item quantity. These bonuses do not multiply a fixed recipe payout.</p></div>
    <p class="small">${refs(['chainRules','grandTree','seaRoute','carryKR','carryRU'])}</p>
   </details>
   <details><summary>Keep, reroll or skip · protecting your profit</summary>
    <p><b>Keep</b> · Protect an offered reward worth at least a Divine, a useful framed carry near the start or a large Remnant near the end. If Opulent is missing, start with Power or another distinct useful effect. Avoid using several charges just to reach a duplicate.</p>
    <p><b>Reroll once</b> · Feeling Lucky? unlocks Liquid Verisium at Farrow. Rerolling replaces the runes, slot count and recipe while respecting area minimums. The timed player rerolled three-slot offers. A more expensive approach includes weak four- and five-slot openers with no useful carry. Record the spend separately and keep a batch cap.</p>
    <p><b>Skip</b> · Check the entire chain for build conflicts. Bloodletting can block leech. Vision can reflect curses. Tempest prevents Shock and Chill. Protective can force a ranged build inside a shield. Leave out a harmful early carry if it risks the rest of the island.</p>
    <p><b>Budget rule</b> · Spend zero Liquid Verisium. A fixed currency chest is unaffected by monster rarity. Leave the long chain for another run.</p>
    <p class="small">${refs(['runeRisks','grandRun','grandBudget'])}</p>
   </details>
   <details><summary>Runeshape lookup · Divines, Perfect Flux, Mirror and Lock</summary>
    <p>Read left to right <b>inside one Remnant</b> in a level 70+ area. Match unlocked recipes to the available inscriptions and confirm the reward in game. Carrying runes between blasts cannot assemble a recipe. A nine-slot offer alone guarantees nothing.</p>
    <div class="gePicker" role="group" aria-label="Filter by number of rune slots">${['all','4','5','6','8','9'].map(n=>`<button type="button" data-ge-slots="${n}" aria-pressed="${recipeFilter===n}">${n==='all'?'All recipes':n+' slots'}</button>`).join('')}</div>
    <div id="geMatches" aria-live="polite">${runeshapes(recipeFilter)}</div>
    <p class="small">The Lock recipe needs Bond twice, in positions 5 and 9. The duplicate carry rule only applies between Remnants. ${refs(['runeBook'])}</p>
   </details>
   <details><summary>Atlas unlocks and travel supplies</summary>
    <p>Take The Quest Continues for +1 area level and up to three Grand Expedition modifiers. Use Gaining Traction for long chains. Double or Nothing can add a second carry with 25% chance, keep one, or turn transfers off. Verify the selected option when switching routes.</p>
    <p>${chain?'For ten islands reserve one full set of three different premium tablets. At the sample pace allow roughly five T15 crossings and two to three paid reveals. For the travel set use cheaper 10/10 Irradiated Tablets with no need to pay for a random modifier.':'Use a white T15 on each connection. Alch only the payout islands. Use the free reveal from Exhumed Ruins when available. Keep the cost of travel in the session even if no island pays out.'}</p>
    ${!chain?`<p><b>Optional travel variant</b> · For a cluster of two or three islands, try one fresh Expedition Tablet and one fresh Abyss Tablet on ordinary T15 crossings. Roll 3–5 safe modifiers and confirm two open slots first. Take only profitable Remnants and pits on the way to the boss. Drop Abyss if it slows you down. Keep the payout islands tablet-free.</p>
    <div class="hl">${external(SHOP.connectorDig.target,'Expedition · 10/10','buy')} ${external(SHOP.connectorAbyss.target,'Abyss · 10/10','buy')}</div>
    <p class="small">Include rolling costs and one charge from each tablet per crossing in Other Div / island. Count travel time once. ${refs(['krTravel'])}</p>`:''}
    ${chain?`<div class="hl">${external(SHOP.grandTravel.target,'Travel · 10%+ effectiveness','buy')} ${external(SHOP.grandCheap.target,'Travel · 8%+ item rarity','buy')}</div>`:''}
    <p class="small">${refs(chain?['grandCosts','grandRun','passives']:['grandBudget','passives'])}</p>
   </details>
  </section>`
 }
 function detail(r,fit){
  const special=!!r.tab,sectionInfo=FARM_SECTIONS[r.tab]
  const revised=Community.revise(r,GuideSync.notes(r.id)),notes=revised.notes
  r=revised.r
  const top=!special&&fit.sorted[0].id===r.id
  const history=runSummary(r.id)
  const travel=['hideouts','mainland'].includes(r.id)
  const risky=!special&&fit.danger&&!travel
  const stone=risky?(r.id==='castle'?'Wait for safe T15–16 battles':r.id==='lineage'?'Wait for reliable boss kills':'Test a safe T15 · one tablet'):r.stone
  const focusNames={explore:'Atlas exploration',packs:'Pack density',boss:'Boss rewards',beacon:'Hideout rewards',keys:'Cryptic Keys'}
  const reason=[focusNames[cfg.focus]?focusNames[cfg.focus]+' selected.':'',...fit.reasons].filter(Boolean).join(' ')
  const warnings=r.id==='mainland'?fit.avoid:[...(special?fit.danger?['Your build settings indicate survival risk. Test on a safe T15 before committing this setup.']:[]:fit.flags),...fit.avoid]
  const quotes=r.watch.map(name=>{
    let p=price(name,market.rates,data.pins)
    if(p.div==null)return ''
    return `<span class="tag">${esc(name)} <b>${fmt(p.div,6)} div</b> · ${esc(p.source)}${p.thin?' · thin':''}</span>`
   }).join('')
  return `<article class="routePane">
   <div class="routeHero">
    <div class="mapArt" aria-hidden="true">${icon(r.icon||r.id,78)}</div>
    <div class="eyebrow pos">${special?sectionInfo.label+' · '+(r.tag||sectionInfo.tag):(top?'Suggested route':'Strategy guide')+' · '+['','Low investment','Standard investment','Special encounter'][r.spend]}</div>
    <h2>${r.title||r.name}</h2><p>${r.summary}</p>
    <div class="hl"><button class="primary" data-run="${r.id}">Track this strategy</button>
    <span class="small">${history?'At current prices · '+history:'Your div/hour appears after two comparable snapshots.'}</span><button class="link" data-go="analytics">Compare strategies</button></div>
   </div>
   ${top&&reason?`<div class="why"><strong>Why this order</strong> ${esc(reason)}</div>`:''}
   ${!top&&!special?`<div class="why"><button class="link" data-route="${fit.sorted[0].id}">Back to ${fit.sorted[0].name}</button> · Top suggestion for your settings</div>`:''}
   ${r.id==='mainland'?`<ol class="fcPath"><li><b>Travel · T15</b><span>Rush the boss, check access</span></li><li><b>Tower · T15–16</b><span>Kill the boss, click the beacon</span></li><li><b>Scout</b><span>Search “hideout” or push onward</span></li></ol>`:''}
   ${r.id==='grand-mirror'?`<ol class="fcPath"><li><b>Place fog</b><span>City + two outer maps</span></li><li><b>Map 1</b><span>Both digs, boss last</span></li><li><b>Check the bank</b><span>Below 200%? Repeat once</span></li></ol>`:''}
   ${GuideUpdates.small(r.id)}
   ${AiUI.small(r.id)}
   ${r.tab==='grand'?`<div class="geNav" role="group" aria-label="Jump to guide section">
    <button data-ge-jump="geGuide">Island guide &amp; runes ↓</button><button data-ge-jump="farmForecast">Island costs ↓</button>
    <button data-ge-jump="way">Waystone &amp; master ↓</button><button data-ge-jump="shopping">Tablet searches ↓</button></div>`:''}
   ${SetupTable.briefing(r)}
   ${r.tab==='grand'?islands(r):''}
   ${GuideForecast.panel(r)}
   <div class="sectionPair">
    <div class="panel way"><div class="eyebrow">Waystone</div><h3>${stone}</h3>${risky?`<p class="small">Full setup · ${r.stone}</p>`:""}<p>${esc(notes.targets)}</p>
     <details class="stExpand"><summary>Roll examples &amp; alternatives</summary><p>${r.rolls}</p><p>${esc(notes.fallback)}</p></details>
     <p class="avoid">${r.avoid}</p>
     ${risky?'<p class="small">The trade search uses the full setup. Use fewer modifiers on a T15 and check the available tablet slots.</p>':''}
     ${r.id==='mainland'?'<h3>Ordinary maps</h3>':''}${SetupTable.wayLinks(r.id)}
     ${warnings.length?`<div class="notice">${warnings.map(esc).join(' ')}</div>`:''}</div>
    <div class="panel master"><div class="eyebrow">Atlas Master</div><h3>${r.master}’s ${ATLAS[r.master].tree}</h3>
    ${r.nodes.map((name,i)=>`<div class="node"><span>${i+1}</span>${esc(name)}</div>`).join('')}
    <p>${esc(r.masterNote||notes.atlas)}</p>
    <button class="link" data-nodes="${r.id}">View passive effects</button></div>
   </div>
   ${special?`<div class="panel treeGuide"><h2>Atlas priorities</h2>${r.atlas.map(line=>`<p>${esc(line)}</p>`).join('')}</div>`:''}
   <div class="panel shopping"><div class="row"><h2>Recommended tablets</h2><span class="small">Instant buyout · Conquerors of Wraeclast</span></div>
    <p>${esc(notes.priority)}</p><p class="small">${r.tip}</p>
    ${!special&&(risky||cfg.funds==='low')&&!['hideouts','mainland','castle','lineage'].includes(r.id)?'<p class="small">Start with a single tablet from the first row if the map allows it. The full shopping list is shown for comparison.</p>':''}
    ${tradeRows(r)}
    ${r.upgrade?`<div class="alternateTrade">${external(SHOP[r.upgrade[0]].target,r.upgrade[1])}</div>`:''}
    ${r.id==='mainland'?'<div class="small sep">Check for a full 1/1 use before purchasing. The tablet is consumed on use.</div>':`<div class="small sep">Searches use the highlighted minimums per tablet. Gold labels are affix names. Grey numbers show each roll’s range. ${external('https://ninthskygames.com/en/poe2/guides/poe2-tablet-guide','Tablet affixes')} · ${r.id==='city-mixed'?'All three Exiled tablet searches require 10/10 charges. The +1 Exile only links drop the secondary condition.':'Trade searches require full charges, even with “Any roll”. That link removes only the modifier requirements and includes offline listings.'} Sign in to Trade if prompted.</div>`}
   </div>
   <div class="panel"><h2>How to run it</h2><ol class="routeSteps">${r.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
    <div class="soft"><h3>Bring along</h3><p>${r.kit}</p><button class="link" data-provisions="${r.id}">Calculate supplies for a batch →</button></div>
    <div class="sep"><h3>What to check after the run</h3><p>${esc(notes.check)}</p></div>
    ${quotes&&r.watch.length>1?`<div class="sep"><h3>Price references</h3><div class="chips">${quotes}</div><small>Per item at current ledger rates. Drops and selling prices vary.</small></div>`:''}
    <div class="sep small">Guide references · ${refs([...r.refs,'masters','stones','slots','trade'])}</div>
   </div></article>`
 }
 function categories(){
  return `<nav class="farmTabs" aria-label="Strategy sections">${Object.entries(FARM_SECTIONS).map(([id,t])=>
    `<a href="${t.path}" class="group-${id}" ${id===section?'aria-current="page"':''}>${icon(t.icon,21)}${t.label}${id==='alerts'?MarketAlerts.badge():id==='community'?GuideUpdates.badge():''}</a>`).join('')}</nav>`
 }
 function overview(t){
  return `<div class="zoneBrief"><div><h2>${t.heading}</h2><p>${t.intro}</p>${section==='city'?`<a class="fcFogLink" href="${fogPath}">Grand Mirror setup · 0–200% in 1–2 maps ↗</a>`:''}</div><button data-prep="${section}">${t.prep}</button></div>`
 }
 function prep(t){
  show(t.prep,`<div class="zonePrep"><h3>${t.heading}</h3><ol class="routeSteps">${t.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
   <div class="soft">${esc(t.timing)}</div><div class="small sep">${refs([...t.refs,'passives'])}</div></div>`)
 }
 let lastRankKey
 function display(force=false){
  if(section==='ai'){
   const key=[LocalAI.status().version,Community.status().version,market.checked,rev,GuideForecast.filter()].join('|')
   if(lastView===section&&lastRankKey===key&&lastMarket===market&&!force)return
   lastView=section;lastRankKey=key;lastMarket=market
   AiUI.draw(categories())
   return
  }
  if(section==='community'){
   if(lastView===section&&!force)return
   lastView=section
   $('strategies').innerHTML=categories()+GuideUpdates.panel()
   return
  }
  if(section==='setups'){
   if(lastView===section&&!force)return
   lastView=section
   $('strategies').innerHTML=categories()+SetupTable.display()
   return
  }
  if(['rankings','consistency','alerts'].includes(section)){
   const key=[data.revision,rev,market.checked,market.warning,!!fetching,GuideForecast.filter(),MarketAlerts.revision()].join('|')
   if(lastView===section&&lastRankKey===key&&!force&&lastMarket===market)return
   lastView=section;lastRankKey=key;lastMarket=market
   $('strategies').innerHTML=categories()+(section==='consistency'?Consistency.display():section==='alerts'?MarketAlerts.display():GuideUpdates.rankNote()+GuideForecast.board())
   return
  }
  const fit=BuildFit.evaluate(cfg),special=section!=='standard',t=FARM_SECTIONS[section]
  const plans=special?SPECIAL_ROUTES.filter(x=>x.tab===section):fit.sorted
  const r=plans.find(x=>x.id===selected[section])||plans[0]
  const key=[r.id,JSON.stringify(cfg),market.checked,market.warning,data.revision,data.s.frames.length,rev,!!fetching].join('|')
  if(lastView===key&&!force&&market===lastMarket)return
  lastMarket=market
  lastView=key
  const linked=profileLink(cfg.url),hasStats=!!cfg.stats
  const guided=hasStats||['pace','boss','safety'].some(k=>cfg[k]&&cfg[k]!=='auto')
  $('strategies').innerHTML=categories()+`<div class="farmSection group-${section}">${special?overview(t):`<div class="planFilters">
   <div class="buildInfo"><div class="hl"><b>${hasStats?'Build stats loaded':guided?'Custom playstyle':linked?'Link saved · add stats':'All builds'}</b>
    ${linked?external(linked,'Open poe.ninja','small'):''}</div>
    <div class="small">${hasStats?Object.entries(cfg.stats).filter(([k])=>['level','className','skill','move','dps'].includes(k)).map(([k,v])=>esc(BuildFit.labels[k])+' '+(typeof v==='number'?fmt(v):esc(v))+(k==='move'?'%':'')).join(' · ')||'Using imported defences':guided?'Recommendations use your clear speed, survival or boss preference.':linked?'Open the page and copy its PoB 2 code to personalise suggestions.':'Browse every route or add your build for a suggested starting point.'}</div></div>
   <button id="tuneBuild">${guided||linked?'Edit build & playstyle':'Link poe.ninja build'}</button>
   ${opt('focus','Goal',{any:'Any reward',explore:'Atlas exploration',packs:'Pack density',keys:'Cryptic Keys',boss:'Boss rewards',beacon:'Hideout rewards'},cfg.focus)}
   ${opt('funds','Investment',{normal:'Standard',low:'Lower cost'},cfg.funds)}
   </div>`}
   <div class="planGrid"><aside>
    <div class="eyebrow">${t.label} guides · ${plans.length}</div>
    <div class="routeList">${plans.map((plan,i)=>`<button class="routeOption" data-route="${plan.id}" aria-pressed="${r.id===plan.id}">${icon(plan.icon||plan.id)}<span>${plan.title||plan.name}<small>${plan.style} · ${plan.master}</small></span>${!special&&i===0?'<i title="Top suggestion">★</i>':''}</button>`).join('')}</div>
    ${special?`<div class="guideHint"><h3>Before you buy</h3><p>${r.id==='grand-mirror'?'Use a regular outer map in the same fog as the City. Reserve a second outer map if the first falls short.':t.aside}</p><p>${t.timing}</p><button class="link" id="tuneBuild">${guided?'Edit build & playstyle':'Link poe.ninja build'}</button></div>`:`<div class="guideHint"><h3>Before you buy</h3><p>${r.id==='mainland'?'Leave regular maps white. Bring a separate stone for each tower. Only roll a tower if you need a tablet slot.':'Six explicit modifiers open three standard slots. Use only what the Map Device allows. Check your Atlas unlocks for Overseer and Irradiated Tablets.'}</p>
    <p>Choose one master and work down the suggested passives as points unlock.</p><button class="link" id="fitExplain">How suggestions work</button></div>`}
   </aside>${detail(r,fit)}</div></div>`
 }
 function savePrefs(){delete selected.standard;put('strategy-prefs',cfg);if(location.hash===rushPath&&section==='standard')history.replaceState(null,'',location.pathname+location.search+fragment());display(true)}
 function browse(id){
  selected[section]=id;display(true)
  if(location.hash!==fragment())history.replaceState(null,'',location.pathname+location.search+fragment())
  if(window.matchMedia('(max-width:880px)').matches){
    $('strategies').querySelector('.routeOption[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'})
    $('strategies').querySelector('.routePane')?.scrollIntoView({block:'start'})
  }
 }
 function init(){
  syncSection()
  cfg=get('strategy-prefs',{})
  $('strategies').addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.ai)return LocalAI.action(b.dataset.ai)
   if(b.dataset.geJump){
    const target=$('strategies').querySelector('.routePane .'+b.dataset.geJump)
    if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});target.scrollIntoView({block:'start'})}
    return
   }
   if(b.dataset.geSlots){
    recipeFilter=b.dataset.geSlots
    for(const choice of document.querySelectorAll('[data-ge-slots]'))choice.setAttribute('aria-pressed',String(choice===b))
    $('geMatches').innerHTML=runeshapes(recipeFilter)
    return
   }
   if(b.dataset.stoneReview)return WaystoneNotes.explain()
   if(b.dataset.encounter)return SetupTable.encounter(b.dataset.encounter)
   if(b.dataset.provisions)return SetupTable.provisions(b.dataset.provisions)
   if(b.dataset.basics)return SetupTable.help(b.dataset.basics)
   if(b.dataset.stClear)return SetupTable.filter(true)
   if(b.dataset.plan){
    const r=routeBy(b.dataset.plan)
    if(!r)return
    section=r.tab||'standard'
    browse(r.id)
    $('strategies').querySelector?.('.routePane')?.scrollIntoView?.({block:'start'})
    return
   }
   if(b.dataset.watch)return MarketAlerts.action(b)
   if(b.dataset.risk)return Consistency.action(b)
   if(b.dataset.prep)return prep(FARM_SECTIONS[b.dataset.prep])
   if(b.id==='tuneBuild')return buildDialog()
   if(b.dataset.run)return runStart(routeBy(b.dataset.run))
   if(b.dataset.route)return browse(b.dataset.route)
   if(b.dataset.nodes){
    let r=routeBy(b.dataset.nodes)
    const intro=r.masterNote||'Choose these as your four points become available. Check the master is active before opening the map.'
    const bonus=r.atlasBonus?`<div class="soft"><h3>Separate Atlas passive</h3><p>${esc(r.atlasBonus)}</p></div>`:''
    show(r.master+'’s '+ATLAS[r.master].tree,`<p>${esc(intro)}</p>
     ${r.nodes.map((n,i)=>`<h3>${i+1}. ${esc(n)}</h3><p>${esc(ATLAS[r.master].nodes[n])}</p>`).join('')}
     ${bonus}${refs(r.id==='grand-mirror'?['hunting','passives']:['masters'])}`)
   }
   if(b.id==='fitExplain')show('How recommendations work',`<p>Default guides assume no character, budget or farming speed. Standard guides do not require 200% Delirium. City and Nuke zone guides stay separate from this ranking. Their setup lists are fixed, and build stats can flag risky modifiers.</p>
    <p>Goals and playstyle change the order. Fast clearing favours Breach, reliable boss kills favour Anomalies, and controlled pulls favour Expedition. Select any route to compare.</p>
    <p>The build reader uses estimates. Movement speed of +45% or more suggests fast travel, below +20% suggests a steadier pace. Exported DPS of one million or more gives boss routes extra weight. A level below 80 or elemental resistance below 75% favours safer maps. These are editable planning assumptions, not in-game requirements.</p>
    <p>Manual pace, boss and survival choices override these estimates. The export reflects its configuration. Missing stats stay unknown. Class and skill names are shown for reference. Local stats never set your dashboard title. PoB is not recalculated here. Recommendations do not predict div/hour.</p>
    <p>Using “Track this strategy” opens a new named session after confirmation. The guide combines profits across tracked sessions and divides by their total measured hours. Unpriced items are excluded. Costs already paid from a tracked stash should not be entered again.</p>
    <p>Conquerors of Wraeclast route notes · Revision ${GuideSync.status().revision} · ${esc(GuideSync.status().date)}. Pricing refreshes separately. Searches open on the official PoE 2 trade website and never place an order.</p>`)
  })
  $('strategies').addEventListener('input',e=>{if(e.target.id==='stQuery')SetupTable.filter()})
  $('strategies').addEventListener('change',e=>{
   const t=e.target
   if(t.id==='aiModel')return LocalAI.action('model',t.value)
   if(t.id==='aiSchedule')return Community.action(t.value)
   if(t.id==='stGroup')return SetupTable.filter()
   if(t.dataset.watchInput)return MarketAlerts.change(t)
   if(t.id==='jpCutoff'){GuideForecast.setCutoff(Number(t.value));display(true);$(t.id)?.focus?.({preventScroll:true});return}
   if(t.dataset.riskInput)return Consistency.change(t)
   const k=t.dataset.fit
   if(['focus','funds'].includes(k)){cfg[k]=e.target.value;savePrefs()}
  })
 }
 return {invalidate(){lastView=''},display,init,sectionFor,fragment,syncSection}
})()

