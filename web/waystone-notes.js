'use strict'
// The review date belongs to the guide content. Market quotes have their own timestamp.
const WaystoneNotes=(()=>{
 const reviewed='2027-01-01'
 const references={
  sample:['EN · 100 Depths maps','https://www.pathoftrader.com/farming/abyss-ulaman-depths'],
  kr:['KR · POE2WAY','https://www.poe2way.com/atlas/farming'],
  krRolls:['KR · Begchi','https://begchi.com/49999'],
  krFog:['KR · Redviles guide','https://gall.dcinside.com/mgallery/board/view/?id=pathofexile&no=1343383'],
  krBlood:['KR · Lineage','https://www.poe2way.com/atlas/farming/guide?view=blood'],
  krBreach:['KR · Breach','https://www.poe2way.com/atlas/farming/guide?view=c1b7080e-17db-4bd5-bc56-096e8dacc11b'],
  krCity:['KR · City rolls','https://www.poe2way.com/atlas/farming/guide?view=6d5bda06-538f-4bc9-ad8a-7447919a250a'],
  cnExile:['ZH · Hilda City','https://gamerch.com/poe2/995602?hl=zh-TW'],
  cn:['CN · POE2 World','https://poe2world.com/farming/strategies/'],
  cnAbyss:['ZH-TW · DevilCat','https://devilcatpoe.com/leagues/abyss-juicy-1-0'],
  cnPath:['CN · Caimogu','https://www.caimogu.cc/post/2475768.html'],
  ruPits:['RU · Abyss','https://exilesbase.com/ru/blog/poe2-abyss-farm-1-0'],
  ruWaves:['RU · Breach','https://exilesbase.com/ru/blog/poe2-breach-farm-1-0'],
  ruFog:['RU · Delirium','https://exilesbase.com/ru/blog/poe2-delirium-farm-1-0'],
  ruNuke:['RU · Nuke setups','https://exilesbase.com/ru/blog/poe2-nuked-zone-farm-1-0'],
  ruDig:['RU · Expedition','https://exilesbase.com/ru/blog/poe2-expedition-farm-1-0'],
  boxes:['EN · Exile Workbench','https://exileworkbench.com/farming/strongboxes'],
  cityAbyss:['EN · BawLoch setup','https://exileworkbench.com/farming/abyss-delirium'],
  dig:['EN · City Expedition','https://farmofexile.com/poe2/article/200-delirium-expedition-farm'],
  nukeTest:['EN · 10-map sample','https://www.reddit.com/r/PathOfExile2/comments/1yw28qf/new_nuketown_farm_is_fun_and_rewarding/'],
  nuke:['EN · Exiles Base','https://exilesbase.com/blog/poe2-nuked-zone-farm-1-0'],
  boss:['EN · Mobalytics','https://mobalytics.gg/poe-2/guides/atlas-rushing-farming-strategy'],
  hide:['EN · Timesaver','https://timesaver.gg/blog/poe2-player-hideout-rewards'],
  castle:['EN · Castle rush','https://conquestcapped.com/guides/path-of-exile-2/conquerors-farming/'],
  supply:['EN · PoExile','https://poexile.com/factions/guide/supplies-and-gold/']
 }
 // A numeric search can be a practical adaptation. Only attribute thresholds present in that source.
 const routes={
  rares:['Lower cost · keep monster rarity','The mixed search combines rare density with the Russian Breach guide’s 20% effectiveness floor. Compare five maps at the same pace before paying for both rolls.',['krRolls','ruWaves']],
  boxes:['Higher density · 45% monster rarity','Use six modifiers to fit all three tablets. The 35% search is a starting filter. The 45% alternative borrows a buried-box fog setup. Only count keys actually dropped.',['boxes','krFog']],
  abyss:['Higher item rarity · 40%','DevilCat uses 25% of each for general loot and keeps the same effectiveness floor when raising item rarity to 40%. If Depths take too long, prioritise easy layouts and completions.',['sample','cnAbyss','cn','ruPits']],
  breach:['Rare loot · 30% effectiveness','Chinese and Korean guides favour pack size for waves. The Russian density variant aims higher, at 25–30%. Use the effectiveness search for rare loot once you can keep the wave open.',['cn','kr','krBreach','ruWaves']],
  lineage:['Three tablets · 6 safe mods','The Korean two-slot approach leaves room for a revive on the stone. Special node rules still apply. Buy a six-mod stone only when a third tablet justifies the risk.',['krBlood','boss']],
  hideouts:['','For a fixed beacon reward, prioritise short paths and easy T15s. Check the mark before opening any special encounter.',['hide','cn']],
  castle:['Resupply only · 85% drop chance','T15 is the Beckon threshold for war maps. Keep spending on troop supplies separate. The optional search is for a six-mod supply route and does not improve the stated Signet odds.',['castle','supply','cn']],
  mainland:['','Scout in one direction. Use white T15s on connections and towers. Only substitute T16s if the pace holds. Save the extra modifier for a shortcut that needs a tablet slot.',['cn','cnPath','krFog']],
  'city-expedition':['Practice · drop the effectiveness floor','The four-tablet City test uses corrupted T15s with 40% effectiveness. Let Jado supply the extra modifier. Start with a safer roll before buying a batch.',['dig','cn']],
  'city-abyss':['Alternative · 6 mods and 55% monster rarity','The Russian eight-mod approach scales Doryani. The 30% monster rarity target comes from a separate Abyss test. Compare the six-mod density alternative if eight costs you pits.',['ruFog','ruPits','cityAbyss']],
  'city-mixed':['Alternative · 6 mods and pack size','Redviles used eight modifiers and 30%+ monster rarity with Hilda and three guaranteed extra Rogue Exiles. The six-mod search comes from a different City setup. No measured hourly uplift was reported.',['krFog','cnExile','krCity']],
  'grand-mirror':['Budget push · any safe 6 mods','The Korean write-up targets 45% monster rarity to build fog with buried boxes. Keep the same three Expedition Tablets. Check fog before committing to a second map.',['krFog','boxes']],
  'nuke-breach':['Test waves · 6 mods','A cheap test run checks whether you can sustain the wave. The eight-mod Doryani target is for repeated farming. Extra pack size comes after 40% effectiveness.',['ruNuke','krBreach','cn']],
  'nuke-expedition':['Steadier layout · uncorrupted','Jado can run six. Phalanx’s 15-map test used eight modifiers, Doryani and a fourth tablet in a nuked City. Those returns are excluded from this three-tablet sample.',['ruNuke','ruDig','nuke']],
  'nuke-abyss':['Lower risk · 6 mods','The nuke guide prioritises 40% effectiveness. The optional 30% monster rarity target comes from separate Abyss tests. The ten-map nuke sample used random corrupted T15s. There is no measured profit bonus for combining both rolls.',['nuke','ruPits','nukeTest']]
 }
 const altLabels={citadels:'High investment · 130% drop chance',halls:'High investment · 130% drop chance',stronghold:'Full shrine set',swords:'Resupply only',unstable:'Effectiveness variant',buried:'More monster rarity','no-fog':'General loot','abyss-fog':'General loot'}
 const date=()=>new Date(reviewed+'T00:00:00+08:00').toLocaleDateString('en-GB',{timeZone:'Asia/Manila',day:'numeric',month:'short',year:'numeric'})
 const anchor=(url,l)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(l)} ↗</a>`
 const links=ids=>ids.map(k=>anchor(references[k][1],references[k][0])).join(' · ')
 function detail(id,compact){
  const data=routes[id],other=Community.preset(id,'Alt')
  const high=id==='nuke-abyss'?Community.preset(id,'Rare'):['mainland','tower','hideouts','hideout-beacon'].includes(id)?STONE_PRESETS.travel16:null
  const upgrade=high?`<div class="stStoneLinks compact">${anchor(high.target,id==='nuke-abyss'?'Optional · add monster rarity':'Optional · T16')}<small>${esc(high.summary)}</small></div>`:''
  const alt=upgrade+(other?`<div class="stStoneLinks compact">${anchor(other.target,other.source&&id==='abyss'?'Stricter item rarity':data?.[0]||altLabels[id]||'Two-slot boss option')}<small>${esc(other.summary)}</small></div>`:'')
  if(compact||!data)return alt
  return `${alt}<details class="stExpand"><summary>Bundled rationale · ${date()}</summary><p>${esc(data[1])}</p><small>${links(data[2])}</small></details>`
 }
 const review=()=>`<button class="link" data-stone-review="yes">Bundled guide · ${date()}</button>`
 function explain(){
  show('Community waystones',`<p>See Strategies → Community for the most recent checks. Bundled guide · ${date()} · Conquerors of Wraeclast</p>
   <p>All guide searches stay within T15–16. The default cost uses T15. These targets combine player tests with practical trade filters. Guides that translate the same run count as one observation. A stronger roll has no automatic profit multiplier.</p>
   <p>Monster rarity adds magic and rare encounters. Item rarity changes loot quality. Effectiveness raises rewards and toughness. Compare net Div/h after deaths, preparation and trading.</p>
   <p>Filters use the values on the stone. Check the remaining revives, tablet slots and unsafe modifiers before buying. Open a strategy for its alternatives and the original sources.</p>
   <div class="table"><table><thead><tr><th>Strategy</th><th>Recommended search</th></tr></thead><tbody>${[...ROUTES,...SPECIAL_ROUTES].map(r=>{const p=Community.preset(r.id);return `<tr><td>${esc(r.name)}</td><td>${anchor(p.target,p.summary)}</td></tr>`}).join('')}</tbody></table></div>
   <p class="small">${links(['kr','cn','ruNuke','dig'])}</p>`,true)
 }
 return {detail,review,explain,reviewed}
})()
