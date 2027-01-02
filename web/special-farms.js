'use strict'
// Special setups are opt-in. Keep them outside the standard build and budget rankings.
Object.assign(ATLAS.Jado.nodes,{
 'Unexpected Missions':'Corrupted waystones add one random map modifier. On Basic Maps they also randomise the map area.',
 'Keen Appraisal':'50% increased Exceptional Items found.'
})
Object.assign(ATLAS.Doryani.nodes,{
 'Volatile Connection':'Areas have a 15% chance to be Cleansed or Corrupted.',
 'Disengaged Safeties':'Map areas are Irradiated. Check the resulting area level before you open the map.',
 'Improved Calibration':'When the map opens, either the waystone prefixes or its suffixes have 25% more effect. Allow for stronger penalties.'
})
Object.assign(ATLAS.Hilda.nodes,{
 'Patient Battue':'A map has a 25% chance to replace one rare with a random map boss and a 5% chance to replace three more. Skip this if boss fights slow down your clear.',
 'Claimed Territories':'Overlord’s Influence and Overlord’s Domain have a 45% chance to add twice as much content. Pick this only if using those Atlas passives.'
})
Object.assign(GUIDE_LINKS,{
 catTest:['Deathboi523 · 20 Cities','https://farmofexile.com/poe2/article/breach-catalyst-city-farm'],
 catVideo:['Deathboi523 · Gameplay','https://www.youtube.com/watch?v=bYEZC6p2qaE'],
 catBatch:['ZH-TW · DevilCat, 164 gifts','https://devilcatpoe.com/leagues/breach-genesis-tree'],
 catTree:['Currency Womb path','https://poe2fun.com/guides/how-to-farm-hiveblood-and-wombgifts'],
 jadoRules:['Jado’s Spycraft','https://poe2db.tw/us/Jados_Spycraft'],
 krTravel:['KR · GameToc travel variant','https://www.gametoc.co.kr/news/articleView.html?idxno=114285'],
 longScout:['RU · Grand Mirror scouting','https://exilesbase.com/ru/blog/poe2-breach-farm-1-0'],
 carryKR:['KR · Rune priorities','https://gall.dcinside.com/mgallery/board/view/?id=pathofexile&no=1341309&page=1'],
 carryRU:['RU · Expedition Atlas','https://exilesbase.com/ru/poe2/atlas/fubgun-full-expedition-juicing-yWVl8pUwjv'],
 islandPaths:['Rumours & leylines','https://conquestcapped.com/guides/path-of-exile-2/expedition-logbooks/'],
 runeRisks:['Rerolls & hazards','https://conquestcapped.com/guides/path-of-exile-2/expedition-remnants-runes/'],
 grandRun:['45 islands · efrything','https://farmofexile.com/poe2/article/juiced-grand-expedition-farm'],
 grandCosts:['Travel & expenses','https://exilescope.com/atlas/juiced-grand-expedition/'],
 grandBudget:['Chest run','https://exilescope.com/atlas/grand-expedition/'],
 islandMods:['Island modifiers','https://poe2db.tw/us/Expedition_Logbook'],
 seaRoute:['Island rumours','https://mobalytics.gg/poe-2/profile/lolcohol/guides/grand-expeditions-and-logbooks'],
 chainRules:['Runic effects','https://poe2db.tw/Verisium_Remnant'],
 grandTree:['Fubgun’s chain','https://exilesbase.com/blog/poe2-expedition-farm-1-0'],
 runeBook:['Runeshape recipes','https://poe2fun.com/guides/poe2-expedition-recipe-unlocks'],
 hunting:['Hilda’s Hunting','https://poe2db.tw/us/Hildas_Hunting'],
 city:['City passives','https://poe2db.tw/us/City'],
 fogRun:['One-map demonstration','https://www.youtube.com/watch?v=L-w98HvdHNA&t=345s'],
 fogClear:['Fog clearing order','https://exileworkbench.com/farming/abyss-delirium'],
 fogRules:['Delirium mechanics','https://poe2db.tw/us/Delirium'],
 fog:['Grand Mirror and City setups','https://exilesbase.com/blog/poe2-delirium-farm-1-0'],
 redviles:['KR · City test and trade filters','https://gall.dcinside.com/mgallery/board/view/?id=pathofexile&no=1343383'],
 exileCity:['ZH · Rogue Exile setup','https://gamerch.com/poe2/995602?hl=zh-TW'],
 cityDig:['City Expedition run','https://farmofexile.com/poe2/article/200-delirium-expedition-farm'],
 crater:['GGG event announcement','https://pathofexile2.com/news/30150'],
 nuke:['Nuke zone routes','https://exilesbase.com/blog/poe2-nuked-zone-farm-1-0'],
 nukePremium:['30-map Breach test · efrything','https://farmofexile.com/poe2/article/200-delirium-breach-farm'],
 breachMods:['Breach Tablet modifiers','https://poe2crafting.com/modifiers/breach-tablet'],
 nukeDig:['Fubgun’s setup','https://exile.codex-wiki.com/guides/nuke-zone-farming-is-insane-2-strats-to-use-path-of-exile-2/'],
 passives:['Atlas passives','https://poe2db.tw/us/Atlas_passive_skill']
})
const FARM_SECTIONS={
 rankings:{label:'Rankings',path:'#strategies/rankings',icon:'rankings'},
 ai:{label:'Local AI',path:'#strategies/ai',icon:'ai'},
 community:{label:'Community',path:'#strategies/community',icon:'community'},
 consistency:{label:'Consistency',path:'#strategies/consistency',icon:'consistency'},
 alerts:{label:'Market alerts',path:'#strategies/alerts',icon:'alerts'},
 standard:{label:'Standard',path:'#strategies',icon:'standard'},
 catalysts:{
  label:'City Breach',path:'#strategies/catalysts',icon:'breach',
  heading:'City Breach without Delirium',tag:'4 tablet slots',
  intro:'Use four Breach Tablets to collect Lavish Wombgifts and Hiveblood. Convert the gifts into Catalysts at the Genesis Tree, then sell in bulk. Choose the budget version if the final rare packs slow your clears.',
  prep:'Set up the Genesis Tree',steps:[
   'Finish the Monastery of the Keepers questline and unlock the Genesis Tree. Birth gifts to progress the tree. Confirm access to the Currency Womb.',
   'Take Diverse Control and Growing Wealth. Eight quest points plus two from Diverse Control and five from Growing Wealth give 15 points for the Currency Womb.',
   'Follow Catalyst Chance toward Complete Refinement. Prioritise Additional Duplicate, Different Catalyst Chance and Additional Item Chance. Leave Ignorant to Power off to keep Reaver, Sibilant and Skittering in the pool.',
   'On the Breach Atlas select Lavish Wombgifts on Breeding Program, then rare Breach monster effectiveness. Check that your City has four tablet slots before shopping.',
   'Check the Hiveblood requirement on your own gifts. Convert in batches and value final Catalysts only. For gifts sold directly, count the sale instead.'
  ],
  aside:'Reserve four-tablet sets for Cities. For each ten completed Cities buy four new 10/10 tablets. Budget ordinary travel stones separately.',
  timing:'Start the clock before travelling. Include all connector maps, deaths, time at the Genesis Tree and sales. Divide by completed Cities.',
  refs:['catTest','catVideo','catTree','catBatch','city','jadoRules']
 },
 city:{
  label:'200% Deli City',path:'#strategies/city',icon:'city',
  heading:'City maps at 200% Delirium',tag:'4 tablet slots',
  intro:'Use a level 75+ City in Grand Mirror fog. Select the extra tablet in History of the Precursors. This reduces explicit tablet modifier effect by 25%.',
  prep:'Prepare the fog',steps:[
   'Complete the Burning Monolith and choose the extra tablet option in History of the Precursors. Use a T15 or T16 with at least six explicit modifiers. Confirm four slots on a City map.',
   'Bookmark cities with unrun maps around them. On T15 scouting maps, use a Delirium Tablet and kill the boss in the fog for a chance to reveal a nearby Grand Mirror.',
   'Clear the Grand Mirror with a T15, including the reflected boss. Aim the fog at a nearby tile so the City and several easy T15 outer maps are covered.',
   'On an outer map in the fog, use Hilda with Breeding Season. Add Patient Battue if you kill bosses quickly. Take Matriarch’s Power on the Atlas if unlocked.',
   'Use three Expedition Tablets with +2 buried Strongboxes each. Aim for 30–35% increased rare monster count on each. Clear both sites, rares and uniques, then finish the map boss. Check for a Simulacrum at 100%.',
   'Only switch to the four-slot City set once the bank is at 200%. The fog setup uses three tablets on an ordinary map.'
  ],
  aside:'Check the City tag and the fog percentage before opening the map. If you see three slots, verify History of the Precursors and the waystone’s modifier count.',
  timing:'Include mirror hunting and travel when measuring the full cycle. For City-only comparisons, start each run at the first City.',
  refs:['city','fog','fogRun','fogRules','fogClear','hunting']
 },
 nuke:{
  label:'Nuke zone',path:'#strategies/nuke',icon:'nuke',
  heading:'Weylin Acropolis blast zone',tag:'3 tablet slots',
  intro:'In Conquerors trade, look northwest of the Burning Monolith for the red zone. Its finite maps have a 100% monster effectiveness bonus. Delirium is optional. The default Nuke forecasts use 200% samples and include Grand Mirror setup.',
  prep:'Plan the route',steps:[
   'Find the destroyed Weylin Acropolis on the Atlas. Travel from a nearby castle your faction controls if available. Other leagues can have a different location.',
   'Mark any Cities and Corrupted Nexuses inside the zone. Clear a reachable Nexus before the surrounding maps. Players report that cleansed maps keep the zone bonus.',
   'Try a normal three-slot node first. The bonus makes monsters tougher. Save your best tablets for maps you can finish reliably.',
   'For optional Delirium, find a Grand Mirror outside the zone and aim the fog into it. Build up on covered outer nodes before using the best maps at 200%.',
   'The lists here assume three slots. On an eligible City with a fourth slot, use another rare tablet for the chosen mechanic. History of the Precursors reduces explicit tablet effect by 25%.'
  ],
  aside:'These maps are limited. Try Breach first for a lower-cost test. Save Expedition for careful remnant chains and Abyss for builds that can sustain repeated rare packs.',
  timing:'For a fair comparison, record the same fog level on each run. Use a custom strategy name for a separate 200% Nuke result.',
  refs:['crater','nuke','city']
 },
 grand:{
  label:'Grand Expedition',path:'#strategies/grand',icon:'expedition',
  heading:'Grand Expedition islands',tag:'Ocean · No fog setup',
  intro:'Choose Runic chains for high investment or Currency chests for a cheap start. Both use T15 waystones on islands off Kingsmarch. Count travel from the first Logbook to the last pickup.',
  prep:'Find an island',steps:[
   'Reach the Ruins of Kingsmarch and follow the Expedition quest. Use an Expedition Logbook to reveal an ocean region next to a completed map.',
   'Preview the rumours. Prefer three or more with a compact cluster of Triskelion Flame icons. Each paid reveal uses one book for the region. Check for free reveals first.',
   'Plan the shortest link between islands. Inspect each node before opening it. Ordinary crossings, bosses and unique destinations are separate from the Grand Expedition encounter.',
   'Use a T15 on each connection. Keep your best stones and tablets for confirmed islands. Islands do not progress mainland hideout hunting.'
  ],
  aside:'Start with a short cluster. The premium sample used 127% character rarity. If kills slow down or your rarity is low, test the chest route first.',
  timing:'Use one session per variant. Start before revealing the region, include detours and failed maps, then count completed Grand Expeditions as the payout maps.',
  refs:['seaRoute','islandMods','chainRules','runeBook']
 },
 setups:{label:'Setup table',path:'#strategies/setups',icon:'setups'}
}
const SPECIAL_ROUTES=(()=>{
 const matriarchPower='Matriarch’s Power · After completing Matriarch Halls, choose 5% increased explicit modifier effect per tablet on the Atlas. Three Expedition Tablets give 15%.'
 const cityPower='Matriarch’s Power · After Matriarch Halls, select 5% increased explicit tablet effect per tablet. Four tablets give 20% increased effect against the 25% City reduction. Jado’s Partial Translations rolls separately.'
 const science={master:'Doryani',nodes:['Evolutionary Pressure','Stitch the Flesh','Disengaged Safeties','Improved Calibration']}
 const spycraft={master:'Jado',nodes:['Unexpected Missions','Mysterious Gifts','Partial Translations','Keen Appraisal']}
 const digTree='Double or Nothing gives a 25% chance for an extra Runic Modifier. On Calculated Investment, choose 1% increased item quantity per Runic Modifier.'
 const pitTree='Select Lord of the Pit for 10% increased Abyssal monster effectiveness per closed pit, capped at 100%. Choose Ulaman on Balance of Power for non-Fissure Abysses.'
 const cityTree='On Civil Turmoil choose the extra rare chance for rare packs. Switch to 6% pack size if you clear ordinary packs faster.'
 const nukeTree='Take 25% monster effectiveness on The Journey Ahead. On Nemesis Rising, choose the increased chance for another rare in rare packs.'
 const tough='Start with a six-mod rare T15 and use a Vaal Orb. Keep safe eight-mod outcomes for Evolutionary Pressure. Check both prefixes and suffixes for penalties that Improved Calibration could magnify.'
 const kit='For self-crafting, bring Orbs of Alchemy, Exalted Orbs and Vaal Orbs. Corruption can spoil a waystone, so keep spares.'
 const digKit='Use ordinary on-map Expeditions. No island or Logbook is required. '+kit
 const digLoot=['Divine Orb','Fracturing Orb','Perfect Exalted Orb']
 const pitLoot=['Omen of Light','Omen of Abyssal Echoes','Divine Orb']
 const digs=[
  'Inspect each site before placing explosives. Reject remnants that stop your damage or recovery.',
  'Hit safe Verisium Remnants early so later remnants gain Runic Modifiers. Cover the large skull markers for Runic monsters as you extend the chain.',
  'Check the final modifier list before detonating. Finish the waves, then repeat at the next site. Record any untracked sales separately.'
 ]
 const catalystPlan={
  tab:'catalysts',icon:'breach',master:'Jado',nodes:['Unexpected Missions','Partial Translations'],
  masterNote:'Unexpected Missions adds a modifier to corrupted stones. Partial Translations gives 0–40% increased explicit tablet effect. The two remaining choices are flexible.',
  stone:'Corrupted T15 · 7–8 mods · four City slots',
  rolls:'Roll a rare T15 to six safe explicit modifiers and corrupt it. Keep runnable seven- or eight-mod outcomes. A safe six-mod City with four open slots is a practice alternative.',
  avoid:'Skip heavy slows and stacked monster life if they cost you stabilisations. Leave room for the extra modifier added by Jado.',
  atlas:['Complete the Burning Monolith and select the extra City tablet in History of the Precursors. It reduces explicit tablet effect by 25%. Confirm four slots in a level 75+ City.',
   'Set Breeding Program to Lavish Wombgifts. Choose rare Breach monster effectiveness on Shape the Chains. Take Diverse Control and Growing Wealth for 15 Currency Womb points.',
   'Prioritise monster effectiveness, rare effectiveness and magic pack size. After unlocking Forest Mastery, select rare monsters for Forest Cities.'],
  steps:['Find a cluster of unrun Cities. Use ordinary T15 connections and record the time and price of each. Keep the four-tablet set for the Cities.',
   'Activate Breaches from open ground and follow the edge. Stabilise the Unstable Breaches and kill the extra rares. Collect Lavish Wombgifts and Hiveblood.',
   'Check the blood required for each gift. Use the Currency Womb with Complete Refinement. If you keep running short, check the Hiveblood roll before buying another set.',
   'Bulk-sell the resulting Catalysts. Count only the final outputs plus unrelated drops. Include the time spent converting and selling before ending the batch.'],
  watch:['Reaver Catalyst','Sibilant Catalyst','Refined Necrotic Catalyst','Refined Reaver Catalyst'],refs:['breachMods']
 }
 const routes=[
  {...catalystPlan,id:'city-catalysts',title:'Catalysts · full set',style:'Three rare-spawn rolls',
   summary:'Farm four-slot Cities without fog and convert Lavish Wombgifts into Catalysts. The 20-City sample prices 44 kinds of drops. It excludes travel, so compare the value per City before committing to the route.',
   slots:[[1,'catBlood'],[3,'catRares']],
   tip:'Use one Hiveblood tablet to supply the Currency Womb and three with +2 stabilisation rares. All four need at least 40% increased Wombgift quantity. Make sure you can finish the closing waves before restocking.',
   kit:'Per ten Cities, bring one Hiveblood and three stabilisation tablets at 10/10, ten corrupted T15s and extra travel stones. '+kit},
  {...catalystPlan,id:'city-catalysts-budget',title:'Catalysts · budget',style:'One rare-spawn roll',
   summary:'Keep all four Wombgift rolls and save on the extra rares. Use this version if simultaneous spawns cost you deaths or the full set is expensive. Track its returns separately.',
   slots:[[1,'catBloodBudget'],[2,'catGifts'],[1,'catRareBudget']],
   tip:'Choose any Wombgift quantity roll on all four. Add at least 50% Hiveblood on one tablet and at least one extra rare on another. Compare actual prices before paying for higher rolls.',
   kit:'Per ten Cities, pack one Hiveblood, two plain Wombgift and one stabilisation tablet, all 10/10. Add ten corrupted T15s and the travel stones. '+kit},
  {id:'grand-chain',tab:'grand',icon:'expedition',title:'Runic chains',style:'High investment · 3 tablets',tag:'3 slots · High investment',
   master:'Doryani',nodes:['Evolutionary Pressure','Improved Calibration','Volatile Connection','Stitch the Flesh'],
   summary:'Best documented high-return setup in this comparison. Stack map modifiers, carry rare effects through the chain and save the biggest Remnants for the end.',
   stone:'Corrupted T15 · 8 mods · effectiveness + item rarity',
   rolls:'Start at 40% monster effectiveness and 10% item rarity as search filters. Sort by effectiveness, check the price and use the broader eight-mod search if needed. The test specified high rolls without exact minimums.',
   avoid:'Three extra random modifiers can turn a marginal map into a failure. Avoid stacked recovery, resistance or damage penalties. Stop upgrading if the final waves stall.',
   atlas:['Match Cultivate the Sea to Grass and take Grass Mastery for the timed route. Choose 20% monster effectiveness for strong builds. The 12% basic-to-Greater currency upgrade is a gentler alternative. Desert with its matching mastery is a harder alternative for more effectiveness.',
    'Select the additional Runic Modifier chance on Double or Nothing and the monster quantity option on Calculated Investment. Choose Remnant on Steady Development and the extra Remnant chance on Expanding Territory.',
    'Use the faster 50% kill requirement on Strategic Advantage only when you can handle overlap. Otherwise give yourself time to clear the previous pack.'],
   slots:[[1,'grandEffect'],[1,'grandRare'],[1,'grandItem']],
   tip:'The three +1 rolls are for payout islands. For a six-mod T15 crossing with three open slots, use cheap effectiveness and item rarity rolls without paying for +1. Skip them when rushing straight to the exit.',
   steps:['Reveal a cluster. Reserve your best sets for high minimum slots, extra Remnants or duplicated Runic Monsters. Check all three slots on the Map Device.',
    'Read every Remnant before placing explosives. Protect valuable guaranteed rewards, then use Liquid Verisium selectively. Plan backwards from your richest reachable finish.',
    'Lay charges from the detonator towards early gold-framed effects. Cover large red flags on the way to late, high-slot Remnants. Recheck the highlights before firing.',
    'Clear each wave, then sweep the blast line for rewards. Record remaining rerolls and tablet charges before opening another island.'],
   kit:'Expedition Logbooks for paid reveals, one eight-mod T15 per island, three full Irradiated Tablets per ten islands and Liquid Verisium. Pack extra T15s and separate cheap tablets for travel.',
   watch:['Divine Orb','Expedition Logbook','Liquid Verisium','Perfect Flux',"Hinekora's Lock",'Mirror of Kalandra'],refs:['grandRun','grandCosts','grandTree']},
  {id:'grand-chests',tab:'grand',icon:'expedition',title:'Currency chests',style:'Low cost · 0 tablets',tag:'No tablets required',
   master:'Doryani',nodes:['Stitch the Flesh'],masterNote:'Take the extra revive first. No further master upgrades are required to start the chest route.',
   summary:'Follow gold currency markers on a simple rare T15. Skip expensive tablets and rerolls. Use short, safe fights to keep chests opened per minute high.',
   stone:'T15 · Alchemy · no corruption required',
   rolls:'Use one Orb of Alchemy on a white T15. The main search finds ready-made rares. Check the price against a white base plus one orb and skip unsafe rolls.',
   avoid:'Avoid damage and recovery penalties that slow the chest route. A long chain can cost more time than the extra rewards cover.',
   atlas:['Use Cultivate the Sea with Water and take Water Mastery for 20% increased currency in chests. Biome masteries require the Burning Monolith and level 75+ areas. Favour extra explosive coverage and chest markers.',
    'Choose Nothing on Double or Nothing to disable inherited Runic Modifiers on this speed route. Switch back before farming Runic chains. Choose Explosive on Steady Development.'],
   slots:[[1,'grandCheap',true]],
   tip:'Leave all slots empty on the first batch. The optional full tablet below is for testing on a spare slot. Compare total time and sales before buying more.',
   steps:['Use a free reveal first, otherwise spend one Logbook on a region with clustered islands. Select chest duplication, additional chest markers and explosive coverage.',
    'Walk the perimeter once. Trace a path through dense groups of gold currency icons. Include any short, safe detour for a valuable recipe.',
    'Place the first blasts for range and coverage. Check the highlighted chests, reposition any wasted charges, detonate and open the excavated chests.',
    'Move to the nearest profitable island. Record chests and time across the entire cluster, including empty crossings.'],
   kit:'One Logbook per paid reveal and a white T15 plus one Orb of Alchemy per island. Bring travel stones. Start with zero tablets and zero Liquid Verisium.',
   watch:['Expedition Logbook','Orb of Alchemy','Divine Orb','Perfect Flux'],refs:['grandBudget','krTravel']},
  {id:'city-expedition',tab:'city',icon:'expedition',title:'Verisium Expedition',style:'Planned detonations',...spycraft,
   summary:'Stack four Expedition Tablets to add Verisium Remnants. Build the chain before triggering the fight and target Runic monsters for currency.',
   stone:'Corrupted T15 · 6+ mods · 40%+ effectiveness',
   rolls:'Aim for at least six explicit modifiers and add item rarity if affordable. Unexpected Missions adds another random modifier when you use a corrupted waystone.',
   avoid:'Avoid stacking extra life and energy shield at 200% fog. A remnant that disables your damage can end the encounter.',
   atlasBonus:cityPower,atlas:[cityTree,cityPower,digTree],slots:[[4,'verisium']],
   tip:'Match both rolls on all four tablets. Compare cost per use before paying for higher rolls. Keep the set for City nodes at full fog.',
   steps:digs,kit:digKit,watch:digLoot,refs:['cityDig','expedition']},
  {id:'city-abyss',tab:'city',icon:'abyss',title:'Abyss & Depths',style:'Sustained clear',...science,
   summary:'Use an overrun map to close many pits. Extra map modifiers feed Doryani’s Evolutionary Pressure while the Abyss tree strengthens later packs.',
   stone:'Corrupted T15 · 8 mods · 30%+ monster rarity',rolls:tough,
   avoid:'Random map modifiers add risk. Skip reduced recovery and extra chaos if they threaten sustain. Test an ordinary 200% map before spending the unique.',
   atlas:[cityTree,pitTree],slots:[[1,'overrun'],[3,'pitMod']],
   tip:'Prioritise one extra random map modifier on each rare tablet. For a denser version, also look for two to three extra rares from Abysses.',
   upgrade:['corruptedPits','Search both Abyss rolls'],
   steps:['Clear space near the first pit. Follow one trail at a time and leave room to retreat.','Close pits before tackling the densest sections. Stop pulling forward when several rare packs overlap.','Enter Abyssal Depths when they appear. Collect omens and include time below ground in this run.'],
   kit:'One fresh Unforeseen Consequences for each map. '+kit,watch:pitLoot,refs:['abyss']},
  {id:'city-mixed',tab:'city',icon:'rares',title:'Mixed rare packs',style:'Rogue Exiles',master:'Hilda',
   nodes:['Breeding Season','Mighty Prey','Ancient Inscriptions','Claimed Territories'],
   summary:'Hunt Heart of the Well in a fogged City. Pair Unforeseen Consequences with three different tablets that each add a Rogue Exile. Clear Ulaman Depths for Omens.',
   stone:'Corrupted T15 · 8 mods · 30%+ monster rarity',
   rolls:'Prefer safe damage and recovery rolls. The six-mod alternative targets 45% effectiveness and 14% pack size. Time it separately.',
   avoid:'Skip speed and critical damage combinations. Mighty Prey can upgrade the map boss, so keep enough single-target damage for the finish.',
   atlas:[pitTree,'Take the extra Rogue Exile chance on Fellow Outcasts and choose Rogue Exiles on The Chosen Path. Use Famous Locals and Uncommon Alliances for pairs.',cityTree,'Use Claimed Territories with Overlord’s Influence or Overlord’s Domain. If neither is active, take Soul Eaters instead and leave the map boss for last.'],
   slots:[[1,'overrun'],[1,'irradiatedExile'],[1,'digExile'],[1,'breachExile']],
   tip:'The main links require +1 Rogue Exile plus at least one of rare count, monster rarity, effectiveness, item rarity or a random map modifier. The cheaper links keep the guaranteed Exile. A chance to spawn one is a different roll.',
   steps:['Find the Rogue Exiles. They can stay in their normal form near pits. Open every coffer.','Finish active Abysses before starting a timed Breach or detonating an Expedition. Avoid running two mechanics at once.','Clear any Depths and finish the boss. Compare time per map against pure Abyss before restocking.'],
   kit:'One single-use Unforeseen Consequences per City. Bring spare corrupted T15s and three different 10/10 tablets with the Exiled prefix.',watch:['Heart of the Well',...pitLoot],refs:['redviles','exileCity','abyss','breach']},
  {id:'grand-mirror',tab:'city',icon:'boxes',title:'Grand Mirror · 0–200%',style:'Setup in 1–2 maps',tag:'3 slots · Setup only',
   master:'Hilda',nodes:['Breeding Season','Soul Eaters','Ancient Inscriptions','Patient Battue'],
   atlasBonus:matriarchPower,
   masterNote:'Start with Breeding Season for 15% increased rare monster count. At tier 4, favour Patient Battue over Mighty Prey if you can kill extra bosses quickly. Soul Eaters is optional for boss rewards.',
   summary:'Use three Expedition Tablets to uncover buried Strongboxes on outer maps. Rare, unique and map boss kills build Deliriousness. Aim for 200% in one or two clears after placing the fog. Save the City until it reaches 200%.',
   stone:'T15 · 6 mods · 45%+ monster rarity',
   rolls:'Choose more magic and rare monsters, then pack size. Pick an easy layout where you can leave the boss until last. Check for three usable tablet slots.',
   avoid:'Skip rolls that slow your clear or risk a death. Save expensive eight-mod waystones for the payout maps.',
   atlas:[matriarchPower,
    'Ancient Inscriptions · Hilda counts tablet types. Three Expedition Tablets are one type, so this adds 8%. Keep all three for the second Expedition. The 8% alone won’t turn a +2 buried Strongbox roll into +3.',
    'Recurring Nightmares · Choose +30% additional Deliriousness for a faster start. Choose +4 maps instead if you need wider fog coverage.',
    'Rare guards · Choose the extra rare monster option on Nemesis Rising and the rare guard pack option on Adversary’s Hoard.'],
   slots:[[3,'dig']],upgrade:['boxesOnly','Cheaper search · +2 boxes only, 10/10'],
   tip:'Reuse the same three tablets on the second outer map. Save your Delirium Tablets for scouting outside the fog. Hilda lacks Jado’s Mysterious Gifts bonus, so budget no Cryptic Keys here.',
   steps:['Find the Grand Mirror first. On travel maps, trigger Delirium and kill the boss before the fog ends for a chance to reveal it. This hunt is separate from the one or two setup maps.',
    'Finish the Grand Mirror encounter, including the reflected boss. Place the fog to cover your target City and at least two expendable non-City maps.',
    'Map 1 · Enter a covered outer map. Find both Expeditions and chain the detonations through the buried boxes and large Runic skulls. Skip remnants that disable your build. Clear the box guards, remaining rares and uniques, then kill the map boss last.',
    'Check the Atlas. At 100% a map can become a Simulacrum. At 200% switch straight to your four-slot City strategy.',
    'Map 2 · If still below 200%, use the remaining charges on a second outer map in the same fog. Repeat the clear and check the City again. Poor spawns or missed packs can require another map.'],
   kit:'Three full Expedition Tablets and two safe T15s. No Logbook needed. For timing, start at the first outer map and stop when the bank reaches 200%. Track the City separately.',
   watch:['Divine Orb'],refs:['hunting','passives','fogRules','expedition','boxes','longScout']},
  {id:'nuke-breach',tab:'nuke',icon:'breach',title:'Breach stabilisation',style:'Lower-cost entry',...science,
   summary:'Use the wave of rares that appears when you stabilise an Unstable Breach. Start on an open node to judge how quickly you can finish a wave.',
   stone:'Corrupted T15 · 8 mods · 40%+ effectiveness',
   rolls:'Test six manageable modifiers first. Once the wave is reliable, try eight-mod corrupted stones. Favour pack size when it does not compromise clear speed.',
   avoid:'Avoid slows that prevent you reaching the edge. Extra monster life is costly when it keeps you from stabilising the Breach.',
   atlas:[nukeTree,'Moment of Risk adds two rares on stabilisation. Choose the 30% rare Breach monster effectiveness option on Shape the Chains.'],
   slots:[[3,'nukeBreach']],tip:'The stabilisation roll comes first. If prices are high, skip the second roll. Only Unstable Breaches trigger the extra rare spawns.',
   upgrade:['stabiliseOnly','Search stabilisation only'],
   steps:['Pick a node with space and clear nearby threats before opening a Breach.','Follow the wave and stabilise each Unstable Breach. Expect the rare pack on closure and leave a retreat path.','Loot after the wave. Compare completion time and failed encounters before adding fog to the next map.'],
   kit:'Three Breach Tablets and a T15 per map. No Breachstone is required. '+kit,watch:['Breachstone','Fracturing Orb','Divine Orb'],refs:['breach']},
  {id:'nuke-breach-juiced',tab:'nuke',icon:'breach',title:'Breach · triple rolls',style:'High investment · 30-map test',...science,
   summary:'Separate premium version of Breach stabilisation. A 30-map 200% Delirium test used three Breach Tablets with monster effectiveness, rare Breach monster effectiveness and +2 rare spawns on stabilisation. Do not budget it using ordinary Breach Tablet prices.',
   stone:'Corrupted T15 · 8 mods · 25%+ effectiveness · 25%+ item rarity',
   rolls:'The runner used eight-mod waystones with high effectiveness, or at least 25% effectiveness and 25% rarity. Item rarity is our interpretation of the unspecified rarity filter; the eight-mod alternative leaves both floors open.',
   avoid:'Skip modifiers that stop waves or stretch the final rare fight. The test used 137% character rarity and did not isolate returns for slower or lower-rarity builds.',
   atlas:[nukeTree,'Use Moment of Risk for two additional rares when stabilising Unstable Breaches and the 30% rare Breach monster effectiveness choice on Shape the Chains. Evolutionary Pressure rewards the explicit map modifiers.'],
   slots:[[3,'nukeBreachJuiced']],
   tip:'Require 10/10 uses and all three rolls. Aim for 10–15% global monster effectiveness, 15–20% rare Breach monster effectiveness and +2 rares on stabilisation. If the premium is too high, use the separate budget Breach guide; its loot sample is not interchangeable.',
   steps:['Find three-slot nodes in the blast zone and prepare 200% Grand Mirror fog on expendable outer maps. Track scouting, activation and fog-building separately.','Confirm the three rolls, full charges and safe corruption. Open the Breach from a cleared path and prioritise the edge until each Unstable Breach stabilises.','Kill the additional rares, then finish the map. Record every saleable drop and charge used, including failed maps and travel time. Compare ten successful maps and their costs against the budget route.'],
   kit:'Three full premium Breach Tablets per ten payout maps, safe corrupted T15s, scouting Delirium Tablets and Grand Mirror setup stones/tablets. No Breachstone. '+kit,
   watch:['Divine Orb','Perfect Orb of Augmentation','Simulacrum Splinter','Potent Liquid Ferocity'],refs:['nukePremium','breachMods','breach']},
  {id:'nuke-expedition',tab:'nuke',icon:'expedition',title:'Runic Expedition',style:'Remnant stacking',...spycraft,
   summary:'Use two tablets for extra Verisium Remnants and a third to increase Runic Modifiers. Make each detonation count on the limited maps around the crater.',
   stone:'Corrupted T15 · 6 mods · 40%+ effectiveness',
   rolls:'Prefer extra rarity after monster effectiveness. Use a corrupted waystone for Unexpected Missions if the extra random modifier is safe.',
   avoid:'Check remnant immunities and damage penalties. On Basic Maps, Jado can change the layout of a corrupted waystone.',
   atlas:[nukeTree,digTree],slots:[[2,'verisium'],[1,'runic']],
   tip:'Use the first pair to add opportunities for chaining. On the third, favour the extra Runic Modifier roll. Compare the combined cost per map with your actual results.',
   steps:digs,kit:digKit,watch:digLoot,refs:['nukeDig','expedition']},
  {id:'nuke-abyss',tab:'nuke',icon:'abyss',title:'Overrun Abyss',style:'High density',...science,
   summary:'Stack extra rares on a map overrun by the Abyssal. Use closed pits to scale later encounters, then clear Depths for omens when they appear.',
   stone:'Corrupted T15 · 8 mods · 40%+ effectiveness',rolls:tough,
   avoid:'Skip stacked extra damage and recovery penalties. Check your clear speed in the zone before adding any Delirium.',
   atlas:[nukeTree,pitTree],slots:[[1,'overrun'],[2,'nukePits']],
   tip:'Look for two to three extra rares and increased monster effectiveness on each rare tablet. As a third roll, consider 20–30% increased monsters spawned by Abysses.',
   steps:['Check that the node is inside the blast zone before committing the single-use tablet.','Close early pits in sequence to raise effectiveness. Keep the next trail inactive until the current pack is under control.','Clear Depths whenever they appear. Give Ulaman rares time to duplicate when possible and track the time spent waiting.'],
   kit:'One fresh Unforeseen Consequences per map and two rare Abyss Tablets with charges. '+kit,watch:pitLoot,refs:['abyss','nukeDig']}
 ]
 return routes.map(r=>({...r,name:STRATEGY_NAMES[r.id],refs:[...FARM_SECTIONS[r.tab].refs,...r.refs,'passives','tablets']}))
})()

