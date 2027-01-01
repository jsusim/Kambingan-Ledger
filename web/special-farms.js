'use strict'
// Special setups are opt-in. Keep them outside the standard build and budget rankings.
Object.assign(ATLAS.Jado.nodes,{
 'Unexpected Missions':'Corrupted waystones add one random map modifier. On Basic Maps they also randomise the map area.',
 'Keen Appraisal':'50% increased Exceptional Items found.'
})
Object.assign(ATLAS.Doryani.nodes,{
 'Disengaged Safeties':'Map areas are Irradiated. Check the resulting area level before you open the map.',
 'Improved Calibration':'When the map opens, either the waystone prefixes or its suffixes have 25% more effect. Allow for stronger penalties.'
})
Object.assign(ATLAS.Hilda.nodes,{
 'Patient Battue':'A map has a 25% chance to replace one rare with a random map boss and a 5% chance to replace three more. Skip this if boss fights slow down your clear.',
 'Claimed Territories':'Overlord’s Influence and Overlord’s Domain have a 45% chance to add twice as much content. Pick this only if using those Atlas passives.'
})
Object.assign(GUIDE_LINKS,{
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
 const routes=[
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
   watch:['Divine Orb'],refs:['hunting','passives','fogRules','expedition','boxes']},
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

