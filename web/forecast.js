'use strict'
const GuideForecast=(()=>{
 const settingsKey='guide-forecast-v1'
 // Untagged manual totals predate the adjustable cutoff. Their split was recorded at 25 Div.
 const legacySplitAt=25
 const units={div:'Divine Orb',ex:'Exalted Orb',chaos:'Chaos Orb'}
 const formats={div:'Div',ex:'Ex',chaos:'Chaos'}
 const routes=[...ROUTES,...SPECIAL_ROUTES]
 const isGrand=r=>r.tab==='grand'
 const isCatalyst=r=>r.tab==='catalysts'
 const travelRequired=r=>isGrand(r)||isCatalyst(r)||r.id==='abyss-cleansed'
 const exactTablets=new Set(['nukeBreachJuiced','cleanRare','pitRewards','fracturingMirrors','catBlood','catGifts','catRares','catBloodBudget','catRareBudget'])
 const unitOf=r=>isGrand(r)?'island':'map'
 const sources={
  catTest:GUIDE_LINKS.catTest[1],
  chiba:GUIDE_LINKS.chiba[1],
  cleanTest:GUIDE_LINKS.cleanTest[1],
  grandChain:'https://farmofexile.com/poe2/article/juiced-grand-expedition-farm',
  grandRun:'https://pathoftrader.com/farming/grand-expedition',
  tracking:'https://www.reddit.com/r/PathOfExile2/comments/1yvyb65/i_tracked_nearly_every_map_i_ran_this_league/',
  krExiles:GUIDE_LINKS.redviles[1],
  redviles:'https://farmofexile.com/poe2/article/abyss-city-farm-with-ulaman',
  cityAbyss:'https://exilesbase.com/blog/poe2-abyss-farm-1-0',
  nukePremium:GUIDE_LINKS.nukePremium[1],
  nukeBreach:'https://www.reddit.com/r/pathofexile2builds/comments/1yvqmha/what_are_you_guys_farming_in_the_100/',
  hive:'https://farmofexile.com/poe2/article/breach-hive-farm',
  hideout:'https://timesaver.gg/blog/poe2-player-hideout-rewards',
  fog:'https://exilesbase.com/blog/poe2-delirium-farm-1-0',
  crater:'https://exilesbase.com/blog/poe2-expedition-farm-1-0',
  city:'https://farmofexile.com/poe2/article/200-delirium-expedition-farm',
  pace:'https://exilescope.com/atlas/expedition-delirium-200/',
  abyss:'https://www.pathoftrader.com/farming/abyss-ulaman-depths',
  atlas:'https://exilescope.com/atlas/abyss-atlas/',
  comparison:'https://raidrelay.com/poe-2-abyss-farming',
  castle:'https://www.pathoftrader.com/farming/castle-signets',
  signets:'https://exile.codex-wiki.com/learn/castle-signet-farming/',
  overrun:'https://exilesbase.com/blog/poe2-delirium-farm-1-0',
  blast:'https://www.reddit.com/r/PathOfExile2/comments/1yw28qf/new_nuketown_farm_is_fun_and_rewarding/',
  expedition:GUIDE_LINKS.nukeDig[1],
  fogExp:'https://www.pathoftrader.com/farming/expedition-delirium',
  fogBreach:'https://www.pathoftrader.com/farming/breach-rare-monsters'
 }
 // Public samples never go into a user's stash. Each supplement has its own denominator.
 const depthOmens={maps:76,source:'comparison',label:'Ulaman Depths · 76 maps',loot:{'Omen of Light':5,'Omen of Abyssal Echoes':22}}
 const abyssCurrency={maps:100,source:'atlas',label:'Atlas Abyss currency · 100 maps',loot:{'Chaos Orb':225,'Exalted Orb':533,'Vaal Orb':142,'Orb of Annulment':8,'Greater Chaos Orb':4,'Perfect Chaos Orb':1,'Greater Exalted Orb':16}}
 const splinters={maps:1,source:'tracking',label:'Mean from 11 fogged Abyss maps',loot:{'Simulacrum Splinter':10.2}}
 const examples={
  'city-catalysts':{maps:20,partial:true,label:'20 Cities · travel excluded',source:'catTest',
   note:'Deathboi523 reported 20 Cities with four tablets and no Delirium. Published totals imply about 4.5 minutes per City, excluding the road between Cities. The 44 listed outputs include final Catalysts. Count no extra revenue for the gifts and Hiveblood consumed. Enter your travel costs and full elapsed time per City. Record your own complete run for a comparable rank.',
   loot:{"Divine Orb":15,"Exalted Orb":240,"Greater Exalted Orb":5,"Chaos Orb":55,"Greater Chaos Orb":3,"Greater Regal Orb":6,"Perfect Regal Orb":1,"Perfect Orb of Transmutation":3,"Perfect Orb of Augmentation":6,"Greater Jeweller's Orb":6,"Perfect Jeweller's Orb":2,"Orb of Alchemy":101,"Orb of Chance":5,"Orb of Annulment":7,"Vaal Orb":42,"Glassblower's Bauble":6,"Blacksmith's Whetstone":38,"Armourer's Scrap":42,"Arcanist's Etcher":13,"Gemcutter's Prism":19,"Adaptive Catalyst":30,"Carapace Catalyst":52,"Chayula's Catalyst":9,"Esh's Catalyst":30,"Flesh Catalyst":58,"Necrotic Catalyst":18,"Neural Catalyst":35,"Reaver Catalyst":19,"Sibilant Catalyst":38,"Skittering Catalyst":10,"Tul's Catalyst":34,"Uul-Netol's Catalyst":23,"Xoph's Catalyst":35,"Refined Adaptive Catalyst":4,"Refined Carapace Catalyst":21,"Refined Chayula's Catalyst":3,"Refined Esh's Catalyst":5,"Refined Flesh Catalyst":12,"Refined Necrotic Catalyst":8,"Refined Neural Catalyst":13,"Refined Reaver Catalyst":7,"Refined Sibilant Catalyst":2,"Refined Tul's Catalyst":5,"Refined Xoph's Catalyst":6}},
  'city-catalysts-budget':{gross:null,label:'Budget · log your own Cities',source:'catTest',
   note:'The budget mix has no separate measured return. Track travel, four tablet charges, the Genesis Tree and sales. Enter the cost of travel and your elapsed minutes per City.'},
  'abyss-cleansed':{gross:null,label:'30 Cleansed maps · no timing',source:'cleanTest',
   note:'The 30-map report estimated about one Fracturing Orb per two maps. It did not record elapsed time or individual Omen totals. Use your own batch with travel and Nexus costs rather than assuming a fixed reward.'},
  'abyss-mirrors':{gross:null,minutes:64/14,label:'14 maps · 64 min · historical pace',source:'chiba',
   note:'A 14-map test reported 15 raw Divines and no Lights. Its other sales cannot be repriced individually. The historical time is available as a reference. Enter current loot to estimate net returns.'},
  // The 67-map run includes 22 connectors. Use the same 45-island divisor
  // for the entire run's loot, elapsed time and allocated travel expense.
  'grand-chain':{maps:45,minutes:435/45,label:'45 islands + 22 travel maps · partial loot',source:'grandChain',refs:['grandRun'],partial:true,
   note:'efrything ran 45 islands and 22 travel maps in 435 minutes with 10 Logbooks and 127% gear rarity. Each island gets 1/45 of total drops and time, including travel. One Perfect Flux came from this run. Unitemized sales and disputed Perfect Orb of Augmentation counts are excluded. The runner did not report Liquid Verisium usage.',
   loot:{'Divine Orb':162,'Chaos Orb':485,'Greater Chaos Orb':60,'Perfect Chaos Orb':4,'Perfect Exalted Orb':27,'Orb of Annulment':29,'Fracturing Orb':3,"Astrid's Creativity":4,'Uncut Skill Gem (Level 20)':3,'Perfect Flux':1}},
  'grand-chests':{gross:null,label:'Budget · record your own islands',
   note:'No per-island budget sample. Record your islands and travel together, or enter gross loot and elapsed minutes per island. The premium route’s loot is excluded.'},
  rares:{gross:1.15,minutes:7.8,label:'48-map all-loot median',proxy:true,source:'tracking',
   note:'Mixed tablets on plain Atlas maps. The published median already values non-Divine loot. No individual stacks were reported, so only costs reprice.'},
  boxes:{gross:1.13,minutes:7.7,label:'20-map all-loot median',proxy:true,source:'tracking',
   note:'The regular three-Expedition median includes other loot. The log does not isolate +2 boxes or count Cryptic Keys separately. Only costs reprice. Pace is from 50 non-Delirium maps.'},
  breach:{maps:50,minutes:6,label:'50 maps · Hive Colonies',source:'hive',
   note:'ImSidVicious cleared Hive Colonies and used the Genesis Tree. Eight Breachlord Sacs came from this loop. Skip the boss drops below if you only clear waves. Unverified tablets are omitted.',
   loot:{'Divine Orb':38,'Chaos Orb':228,'Exalted Orb':438,"Perfect Jeweller's Orb":9,'Greater Chaos Orb':5,'Greater Exalted Orb':23,'Orb of Chance':13,'Orb of Annulment':4,'Perfect Exalted Orb':3,'Perfect Orb of Augmentation':8,'Perfect Orb of Transmutation':9,'Essence of the Breach':12,'Perfect Essence of Battle':6,'Ornate Wombgift':43,'Revelatory Wombgift':6},
   bosses:{'Breachlord Sac':8,"Esh's Prowess":1,"Breachlord's Amalgam":1}},
  lineage:{gross:1.37,minutes:7.7,label:'11 boss maps · all loot',proxy:true,source:'tracking',
   note:'This is an all-loot median from two boss tablets and one Irradiated. Only costs reprice. No reliable Lineage Support rate was reported. Use a complete sample to include specific gems and unlock maps.'},
  mainland:{gross:null,proxy:true,label:'Travel · log your run',note:'No loot baseline. Complete a timed run with a map count, or supply your own drops and pace.'},
  hideouts:{maps:5,loot:{'Divine Orb':1},minutes:4,label:'One chest · scenario',proxy:true,source:'hideout',
   note:'Endgame scenario with one 1 Div chest over five T15 maps at four minutes each. No reliable average for player-selected rewards or travel drops. Replace with your own complete chain including failures and marketable loot.'},
  'city-mixed':{maps:30,minutes:8.1,proxy:true,label:'Rogue Exiles · untimed estimate',source:'redviles',pace:'tracking',refs:['krExiles','comparison','cityAbyss'],
   note:'Redviles’ 30-map fog test lacks timed, itemised results. This scenario uses the general City estimate of two Divines per map and one Heart every two maps. No extra raw Divines are assumed for fog. The Korean notes estimate one valuable Omen per 11–13 maps. The split is uncertain. Other currency, splinters and pace come from separate runs. Check prices for the Exiled prefix before buying.',
   loot:{'Divine Orb':60,'Heart of the Well':15},
   supplements:[{maps:12,label:'One estimated Omen per 12 maps, split by Ulaman rates',source:'krExiles',loot:{'Omen of Light':5/27,'Omen of Abyssal Echoes':22/27}},abyssCurrency,splinters]},
  'nuke-breach-juiced':{maps:30,minutes:6,label:'30 Nuke maps · 137% rarity · partial loot',source:'nukePremium',partial:true,
   note:'efrything reported 186.8 Div gross, 90.2 Div expenses and 32.2 Div/h. This implies about 180 minutes, or 6 minutes per map, before unverified Grand Mirror overhead. Only individually listed loot is repriced; the unitemised remainder is excluded. The article quotes 8 Div per tablet but does not verify current 10/10 listings. Enter a confirmed full-charge price for all three rolls if none is available. The default setup spreads separate scouting and fog-push costs and time across payout maps.',
   loot:{'Divine Orb':78,'Chaos Orb':296,'Greater Chaos Orb':9,'Perfect Chaos Orb':1,'Exalted Orb':721,'Greater Exalted Orb':28,'Perfect Exalted Orb':3,'Orb of Annulment':17,'Perfect Orb of Augmentation':20,'Simulacrum Splinter':462,'Potent Liquid Ferocity':1}},
  'nuke-breach':{maps:1,minutes:8.8,label:'Nuke Breach · ~20 maps',source:'nukeBreach',pace:'tracking',
   note:'The Nuke report gives 2–3 raw Divines per map. The midpoint is combined with non-Divine drops from 50 fogged Breach maps outside the zone. Those used Wraeclast Besieged. Pace comes from four 200% Breach maps.',
   loot:{'Divine Orb':2.5},
   supplements:[{maps:50,label:'Fogged Breach · 50 maps',source:'fogBreach',loot:{'Simulacrum':1,'Chaos Orb':170,'Reaver Catalyst':22,'Concentrated Liquid Isolation':1,'Perfect Exalted Orb':2,'Refined Necrotic Catalyst':11,'Perfect Orb of Augmentation':14,'Revelatory Wombgift':5,"Xoph's Catalyst":35,'Orb of Annulment':6,'Exalted Orb':764,'Sibilant Catalyst':20}}]},
  'grand-mirror':{gross:0,label:'Setup budget',note:'Zero loot assumed for setup. Log a timed run or use a complete list of the drops earned on your outer maps.'},
  'city-expedition':{maps:40,minutes:9,label:'40 City maps · 146% rarity',source:'city',pace:'pace',
   note:'Prices all listed currency, 43 Logbooks and a level 20 Uncut Skill Gem from efrything’s 40-map test. The character had 146% rarity. Fog preparation is charged separately.',
   loot:{'Divine Orb':177,'Chaos Orb':555,'Greater Chaos Orb':78,'Perfect Chaos Orb':6,'Exalted Orb':1880,'Greater Exalted Orb':94,'Perfect Exalted Orb':7,'Orb of Annulment':54,'Expedition Logbook':43,'Perfect Orb of Augmentation':25,'Uncut Skill Gem (Level 20)':1}},
  'nuke-abyss':{maps:10,minutes:9,pace:'tracking',label:'10 Nuke maps · 14% rarity · estimated sales',source:'blast',
   note:'The player used Doryani and 14% gear rarity. Individual maps yielded 1 to 8–9 raw Divines. Pace comes from a separate run. The ten maps include 350 Chaos in lesser currency, emotions and essences plus 250 Chaos for bases (midpoint of 200–300). Both follow the Chaos rate. Exclude unsold stacks in Analyze. The player gave no Omen counts. Optional Omens come from a separate Ulaman test.',
   loot:{'Divine Orb':45,'Chaos Orb':125,'Greater Chaos Orb':3,'Exalted Orb':465,'Greater Exalted Orb':32},
   sales:[['Currency, emotions and essences',350],['Exceptional bases · midpoint',250]],supplements:[depthOmens]},
  'city-abyss':{maps:10,minutes:9,pace:'tracking',label:'10 Doryani Cities',source:'overrun',
   note:'Godrique reported about two raw Divines per City with Doryani. Other drops had no counts, so this remains a rough estimate. Optional additions use Ulaman Omens, currency from 100 Atlas Abyss maps and splinters from 11 fogged maps. The isolated Voices drop is excluded.',
   loot:{'Divine Orb':20},supplements:[depthOmens,abyssCurrency,splinters]},
  abyss:{maps:100,minutes:4.8,label:'100 maps · 9 Lights',source:'abyss',
   note:'KOSX_01 used three Depths tablets and Ulaman over about eight hours. Nine Omens of Light is a high result. The test used plain six-mod stones. The recommended roll earns no assumed bonus. The Chaos already includes sold Hearts of the Well. Smaller unlisted stacks and extra crafting expenses are excluded.',
   loot:{'Divine Orb':31,'Omen of Light':9,'Omen of Abyssal Echoes':29,'Omen of Sinistral Necromancy':15,'Omen of Dextral Necromancy':13,'Omen of Putrefaction':8,'Omen of the Sovereign':2,'Chaos Orb':465,'Greater Chaos Orb':3,'Perfect Exalted Orb':1,'Greater Exalted Orb':21,'Exalted Orb':21,'Fracturing Orb':3,'Orb of Annulment':9,"Perfect Jeweller's Orb":4}},
  castle:{maps:12,minutes:5,label:'6 battles + 6 castles',source:'castle',refs:['signets'],
   note:'Kowa’s pre-1.0.1 loop took just under an hour with 42,000 supplies stocked. It included an unusually lucky 14 raw Divines and Benevolence. Assumes tradeable signets. Resupply time, untradeable gold and three unspecified tablets are excluded.',
   loot:{"Sevira's First Signet":2,"Sevira's Second Signet":2,"Sevira's Third Signet":2,'Bloodvial of Komaki':2,'Bloodvial of Eldra':2,'Bloodvial of Rithva':2,'Auric Gold':2,'Incurable Hide':2,"Perfect Jeweller's Orb":1,'Perfect Orb of Transmutation':2,'Expedition Logbook':1,'Waystone (Tier 15)':19,'Exalted Orb':53,'Greater Exalted Orb':4,'Chaos Orb':25,'Greater Chaos Orb':4,'Divine Orb':14,'Benevolence':1}},
  'nuke-expedition':{maps:1,minutes:13,pace:'crater',label:'Nuke Expedition · midpoint',source:'expedition',
   note:'Uses the midpoint of Fubgun’s 7–8 raw Divines per map. Non-Divine drops come from ten fogged Expedition maps outside the Nuke zone. Their four-slot setup differs from this three-slot guide. Pace comes from a separate Nuke City test.',
   loot:{'Divine Orb':7.5},supplements:[{maps:10,label:'Fogged Expedition · 10 maps',source:'fogExp',loot:{'Chaos Orb':72,'Orb of Annulment':6,'Verisium':26211,'Greater Chaos Orb':16,'Exalted Orb':305,'Vaal Orb':56,'Simulacrum Splinter':47,"Perfect Jeweller's Orb":2,'Perfect Orb of Augmentation':3,'Orb of Chance':10}}]}
 }
 const generic={gross:null,proxy:true,label:'No sample',note:'Log a timed run with map counts or enter your own gross loot per map.'}
 function fullQuote(key,name,market,uses){
  const missing={name,div:null,source:'No verified '+uses+'/'+uses+' quote',caution:true}
  if(uses===1){
   // These two names identify consumable uniques. They cannot be traded after use.
   const q=pricesFor(name,market,{})
   return q.div>0&&(q.uses==null||q.uses===1)?{...q,uses:1}:missing
  }
  const family=slug(name)
  const random=['pitMod','corruptedPits'].includes(key)
  // A plain Irradiated Tablet is not a price for the additional modifier.
  const keys=exactTablets.has(key)?[key]:['grandEffect','grandRare','grandItem'].includes(key)?[key,'irradiated-tablet-random']:
   key==='depthsOnly'?[key,'depths',family]:[key,random?family+'-random':family==='abyss-tablet'?'abyssRares':null,family].filter(Boolean)
  for(const k of keys){
   const q=market.fullTablets?.[k]
   if(q?.uses!==10||!Number.isFinite(q.div)||q.div<=0)continue
   const old=!q.time||Date.now()-Date.parse(q.time)>86400000
   return {...q,name,old,matched:k,caution:!!(old||q.thin||/Reference|Cached/.test(q.source)||market.stale)}
  }
  return missing
 }
 const singleUse=new Set(['overrun','forest'])
 function recipe(r){
  if(['hideouts','mainland','castle'].includes(r.id))return {}
  if(r.id==='lineage'||r.id==='grand-chests')return {'Orb of Alchemy':1}
  const lines={'Orb of Alchemy':1,'Exalted Orb':2}
  if(['city-catalysts','city-catalysts-budget','abyss-cleansed','city-expedition','city-abyss','city-mixed','nuke-breach','nuke-breach-juiced','nuke-expedition','nuke-abyss','grand-chain'].includes(r.id))lines['Vaal Orb']=1
  return lines
 }
 function pricesFor(name,market,pins){
  const p=price(name,market.rates,pins)
  const date=p.time?Date.parse(p.time):NaN
  const old=Number.isFinite(date)&&Date.now()-date>86400000
  const caution=p.thin||old||/Reference|Cached/.test(p.source)||market.stale||(!market.checked&&p.source!=='Override')
  return {...p,old,caution}
 }

 // A large stack or a bundle of sale proceeds is not a single jackpot.
 // Mark gains before averaging. Losses remain costs in both views.
 function totalsByType(drops,config){
  const {consistent,threshold=JACKPOT_DIV,omitted=[]}=config
  let jackpot=0
  for(const x of drops){
   // Omit only gains, once, before evaluating the jackpot scenario.
   x.original=x.value
   x.omitted=x.value>0&&x.type!=='adjust'&&omitted.includes(slug(x.name))
   if(x.omitted){x.excluded=x.value;x.value=0}
   x.jackpot=x.value>0&&x.category!=='raw'&&x.type!=='sale'&&x.type!=='adjust'&&x.price>=threshold
   if(!x.jackpot)continue
   jackpot+=x.value
   if(consistent){x.excluded=x.value;x.value=0}
  }
  const sum=key=>drops.reduce((v,x)=>v+(x.category===key&&x.value!=null?x.value:0),0)
  const raw=sum('raw'),omens=sum('omen'),other=sum('other')
  const unpriced=drops.filter(x=>x.value==null).map(x=>x.name)
  return {raw,omens,other,unpriced,drops,jackpot,gross:drops.some(x=>x.value!=null)?raw+omens+other:null}
 }
 function category(name){
  return slug(name)==='divine-orb'?'raw':slug(name).startsWith('omen-of-')?'omen':'other'
 }
 function valueDrops(sample,market,pins,config){
  const drops=[],seen=new Set()
  const extras=(sample.supplements||[]).filter(()=>config.estimates!==false)
  function add(name,count,set,type,display=name){
   const k=slug(name)
   // A missing category can come from another run, never a second copy of primary loot.
   if(type==='proxy'&&(seen.has(k)||k==='divine-orb'))return
   if(type!=='sale')seen.add(k)
   const p=pricesFor(name,market,pins)
   const qty=count/set.maps
   drops.push({name:display,item:name,count,maps:set.maps,qty,price:p.div,value:p.div==null?null:qty*p.div,
    type,category:category(name),source:set.source,label:set.label,provider:p.source,time:p.time,caution:p.caution})
  }
  for(const [name,count] of Object.entries(sample.loot))add(name,count,sample,'sample')
  if(!config.skipBoss)for(const [name,count] of Object.entries(sample.bosses||{}))add(name,count,sample,'boss')
  for(const [name,count] of sample.sales||[])add('Chaos Orb',count,sample,'sale',name)
  for(const set of extras)for(const [name,count] of Object.entries(set.loot))add(name,count,set,'proxy')
  return {...totalsByType(drops,config),maps:sample.maps}
 }
 function recorded(own,market,pins,config){
  const items=new Map()
  for(const row of own.rows)for(const x of row.value.items){
   // profitBreakdown already nets across tabs within each session. Keep gains
   // apart from losses of the same high-value item in a different session.
   const key=slug(x.name)+(x.group==='jackpots'&&x.value>0?':gain':''),p=pricesFor(x.name,market,pins)
   const entry=items.get(key)||{name:x.name,item:x.name,price:p.div,provider:p.source,time:p.time,category:category(x.name),
    maps:own.maps,count:0,qty:0,value:0,type:'history',caution:p.caution}
   entry.count+=x.delta;entry.qty=entry.count/own.maps;entry.value+=x.value/own.maps
   items.set(key,entry)
  }
  const out=[...items.values()].filter(x=>x.qty||x.value)
  if(own.adjust)out.push({name:'Signed adjustments',category:'other',type:'adjust',value:own.adjust/own.maps})
  const result=totalsByType(out,config)
  result.maps=own.maps
  if(!out.length)result.gross=0
  return result
 }
 // A matched community table can change default item counts, never prices,
 // route setup, player data or the basket used for price movement alerts.
 function matchedSample(id,base){
  const key=({'city-expedition':'city',breach:'hive',abyss:'abyss'})[id]
  if(!key||typeof Community==='undefined'||typeof CommunitySamples==='undefined')return base
  const live=CommunitySamples.validate(key,Community.sample(key))
  const reviewed=typeof GuideSync==='undefined'?null:GuideSync.sample(key,base)
  // Prefer the larger matched run. For equal map counts, keep the direct
  // observation when the source was checked after the guide review.
  const useReview=reviewed&&(!live||reviewed.maps>live.maps||reviewed.maps===live.maps&&
   !(Community.status?.().cache?.sets?.[key]?.at>=Date.parse(GuideSync.status().date+'T00:00:00+08:00')))
  const counts=useReview?reviewed:live
  if(!counts)return base
  const details={
   city:['Farm of Exile · City Expedition','The item counts come from efrything’s 200% City test. The guide uses a separate pace estimate and includes Grand Mirror setup in the ranking.'],
   hive:['Farm of Exile · Hive Colonies','ImSidVicious used the Genesis Tree. Disable Hive boss drops if you only clear waves. Tablet sales without confirmed charges are excluded.'],
   abyss:['Path of Trader · Ulaman','KOSX_01 ran six-modifier T15s. The Chaos count includes Heart sales. Only the tracked rows are valued. Omen drops can vary sharply.']
  }[key]
  return {...base,...counts,label:counts.maps+' maps · '+details[0],
   note:details[1]+(useReview?' Using reviewed counts from guide revision '+GuideSync.status().revision+'.':' Using the last matched community table. See Community for the last check.')+' Ledger applies its own prices, pace and costs.'}
 }
 function incoming(r,market,pins,history,config){
  const matching=history.filter(s=>s.maps>0&&strategyLabel(s).trim().toLowerCase()===r.name.toLowerCase())
  const own=StrategyAnalytics.analyze(null,matching,market.rates,pins,{threshold:config.threshold}).total
  const manual=config.gross!=null
  const custom=!manual&&config.basket?.maps>0&&config.basket.loot
  const usingSample=!manual&&!custom&&!own.maps
  const base=examples[r.id]||generic
  const sample=usingSample&&!config.fixedSample?matchedSample(r.id,base):base
  let gross=sample.gross,minutes=own.maps?own.ms/60000/own.maps:sample.minutes||6
  let {note,label,source}=sample,pace=own.maps?null:sample.pace,approx=!own.maps&&!sample.minutes,uncertain=false
  let refs=sample.refs||[],kind=sample.proxy?'Scenario':'Sample',itemized=null
  if(manual){
   gross=config.gross;note='Your all-in gross replaces all individual drops.';source=null;refs=[];kind='Custom';label='Custom gross'
  }else if(custom){
   itemized=valueDrops(config.basket,market,pins,config)
   source=null;refs=[];kind='Custom';label=config.basket.maps+' '+unitOf(r)+'s · your drops'
   note='Your complete list replaces both the guide and recorded loot. Unit values follow current ledger prices.'
  }else if(own.maps){
   itemized=recorded(own,market,pins,config)
   kind='History';label=own.count+(own.count===1?' run':' runs')+' · '+own.maps+' '+unitOf(r)+'s'
   note='Counts are net changes across your completed runs with map counts. Only tracked changes and adjustments count. The forecast replaces recorded outside costs with current costs.'
   source=null;refs=[];uncertain=own.rows.some(x=>x.value.quality.length||x.s.frames.some(f=>f.approx))
  }else if(sample.loot){
   itemized=valueDrops(sample,market,pins,config)
   if(!sample.proxy)kind=itemized.drops.some(x=>x.type==='proxy')?'Modelled':'Repriced'
   if(sample.supplements&&config.estimates===false)label+=' · direct only'
   if(sample.bosses&&config.skipBoss)label+=' · waves only'
  }
  if(itemized){
   gross=itemized.gross
   uncertain=uncertain||itemized.drops.some(x=>x.caution||x.value==null)
  }
  const partial=!!(usingSample&&sample.partial)
  if(partial){kind='Partial sample';uncertain=true}
  if(config.minutes!=null){minutes=config.minutes;approx=false;pace=null;label+=' · custom pace'}
  else if(approx&&travelRequired(r)){minutes=null;label+=' · enter time'}
  else if(approx)label+=' · example pace'
  else if(manual||custom){label+=own.maps?' · your pace':' · sample pace';pace=own.maps?null:(sample.pace||sample.source)}
  // A total without item counts cannot establish the absence of jackpot gains.
  const allGross=itemized&&config.consistent&&gross!=null?gross+itemized.jackpot:gross
  const split=itemized?itemized.jackpot:gross===0?0:(config.splitAt??legacySplitAt)===(config.threshold??JACKPOT_DIV)?config.jackpot:null
  const regularGross=allGross==null||split==null?null:config.consistent&&itemized?gross:allGross-split
  const needsSplit=allGross!=null&&regularGross==null
  if(config.consistent)gross=regularGross
  return {gross,allGross,regularGross,needsSplit,partial,minutes,note,label,source,refs,pace,approx,own:own.maps||0,uncertain,scenario:usingSample&&!!sample.proxy,kind,itemized,usingSample}
 }
 function hourlyPair(allGross,regularGross,cost,minutes){
  const rate=gross=>gross==null||cost==null||!(minutes>0)?null:(gross-cost)*60/minutes
  return {withHourly:rate(allGross),withoutHourly:rate(regularGross)}
 }
 function calculate(r,market,pins,history,config={}){
  const inputs=incoming(r,market,pins,history,config)
  const lookup=name=>pricesFor(name,market,{})
  const items=config.items||{},lines=[]
  const tier=15
  const needsExtra=travelRequired(r)&&!(Number.isFinite(config.extra)&&config.extra>=0)
  const extra=needsExtra?null:config.extra||0,attempts=config.attempts||1
  const recipeRows=Object.entries(recipe(r)).map(([name,n])=>({name,n,p:lookup(name)}))
  const craft=recipeRows.some(x=>x.p.div==null)?null:recipeRows.reduce((v,x)=>v+x.n*x.p.div,0)
  function add(key,name,count,baseUses,optional,shop){
   const entry=items[key]||{},stone=key==='stone'
   const quote=stone?pricesFor(name,market,{}):fullQuote(key,name,market,baseUses)
   // Legacy travel overrides were attached to a different waystone. Leave
   // them stored, but require a fresh price for the endgame version.
   const legacy=stone&&['mainland','hideouts'].includes(r.id)&&entry.endgame!==true
   const manual=!legacy&&Number.isFinite(entry.amount)&&entry.amount>=0&&(stone||entry.uses===baseUses&&entry.confirmed===true&&entry.amount>0)
   const unit=manual?entry.unit||'div':'div'
   const fx=manual?pricesFor(units[unit],market,{}):null
   const enabled=entry.enabled??!optional
   const unitValue=manual?(fx.div==null?null:entry.amount*fx.div):quote.div
   const uses=baseUses
   let cost=unitValue==null?null:unitValue*count/uses
   if(stone&&!manual)cost=cost==null||craft==null?null:(cost+craft)*attempts
   const caution=enabled&&(manual?(unit!=='div'&&fx.caution||!entry.time||Date.now()-entry.time>86400000):quote.caution||stone&&recipeRows.some(x=>x.p.caution))
   lines.push({key,stone,name,count,quote,enabled,shop,optional,baseUses,uses,unitValue,cost:enabled?cost:0,caution,manual,unit,entry})
  }
  add('stone','Waystone (Tier '+tier+')',1,1,false,SHOP['way'+tier])
  for(const [count,key,optional] of r.slots){
   if(r.id==='castle')continue
   const shop=SHOP[key]
   add(key,shop.name||shop.type,count,singleUse.has(key)?1:10,!!optional||key==='forest',shop)
  }
  const tablets=lines.slice(1).some(x=>x.cost==null)?null:lines.slice(1).reduce((v,x)=>v+x.cost,0)
  const upfront=tablets==null?null:lines.slice(1).reduce((v,x)=>v+(x.enabled?x.unitValue*x.count:0),0)
  const subtotal=lines.reduce((v,x)=>v+(x.cost||0),extra??0)
  const stone=lines[0].cost
  const cost=needsExtra||stone==null||tablets==null?null:stone+tablets+extra
  const net=cost==null||inputs.gross==null||!(inputs.minutes>0)?null:inputs.gross-cost
  const hourly=net==null?null:net*60/inputs.minutes
  const missing=lines.filter(x=>x.cost==null).map(x=>x.name)
  if(needsExtra)missing.push(isGrand(r)?'Logbooks, travel and rerolls per island':'Travel expenses per payout map')
  const caution=lines.some(x=>x.caution)||inputs.uncertain
  const genericTablets=lines.some(x=>!x.stone&&x.enabled&&!x.manual&&!x.shop.name&&(!exactTablets.has(x.key)&&(!isGrand(r)||x.quote.matched!==x.key)))
  return {r,config,...inputs,...hourlyPair(inputs.allGross,inputs.regularGross,cost,inputs.minutes),lines,upfront,subtotal,needsExtra,recipeRows,craft,attempts,stone,tablets,extra,cost,net,hourly,missing,caution,genericTablets}
 }

 const prepRoute=routes.find(r=>r.id==='grand-mirror')
 const defaults={scouts:4,scoutMinutes:4,activation:1,activationMinutes:4,push:2,payouts:5,overhead:0,extra:0,loot:0}
 const canFog=r=>!isGrand(r)&&!isCatalyst(r)&&!['abyss-mirrors','abyss-cleansed','grand-mirror','castle','mainland'].includes(r.id)
 const usualFog=r=>canFog(r)&&['city','nuke'].includes(r.tab)
 const activeFog=(r,c)=>canFog(r)&&(r.tab==='city'||(c.fog??usualFog(r)))
 function bank(mkt,push,custom={}){
  const plan={...defaults,...custom}
  if((plan.splitAt??legacySplitAt)!==(push.config.threshold??JACKPOT_DIV))delete plan.lootJackpot
  const {scouts,scoutMinutes,activation,activationMinutes,payouts,overhead,extra,loot}=plan
  const tablet=fullQuote('scouting','Delirium Tablet',mkt,10)
  const scout=pricesFor('Waystone (Tier 15)',mkt,{})
  const mirror=pricesFor('Waystone (Tier 15)',mkt,{})
  const full=plan.confirmed===true&&plan.uses===10&&Number.isFinite(plan.price)&&plan.price>0?plan.price:tablet.div
  const huntCost=!scouts?0:scout.div==null||full==null?null:scouts*(scout.div+full/10)
  const placementCost=activation?mirror.div:0
  const pushCost=!plan.push?0:push.cost==null?null:plan.push*push.cost
  const missing=[]
  if(huntCost==null)missing.push('T15 or 10/10 Delirium Tablet')
  if(placementCost==null)missing.push('T15 activation')
  if(pushCost==null)missing.push(...push.missing)
  const cost=missing.length?null:huntCost+placementCost+pushCost+extra
  const minutes=scouts*scoutMinutes+activation*activationMinutes+plan.push*push.minutes+overhead
  const incomeFor=(base,scouting)=>scouting==null||plan.push&&base==null?null:scouting+plan.push*(base??0)
  const allIncome=incomeFor(push.allGross,loot)
  const regularIncome=incomeFor(push.regularGross,loot===0?0:plan.lootJackpot==null?null:loot-plan.lootJackpot)
  const income=push.config.consistent?regularIncome:allIncome
  const caution=!!((scouts&&(tablet.caution||scout.caution))||(activation&&mirror.caution)||(plan.push&&push.caution))
  return {plan,tablet,full,scout,mirror,push,huntCost,placementCost,pushCost,missing,cost,minutes,income,allIncome,regularIncome,payouts,caution}
 }
 function setup(plan=prefs().bank||{}){
  return bank(market,model(prepRoute),plan)
 }
 // Divide the cost, loot and time of one bank across productive maps once.
 // Other maps in this bank can use different strategies.
 function project(base,b,c=base.config||{}){
  const fog=activeFog(base.r,c)
  const use=fog&&!(c.included&&(base.own||c.gross!=null||c.basket))
  const n=use?b.payouts:1
  const setupCost=use?b.cost==null?null:b.cost/n:0
  const setupTime=use?b.minutes/n:0
  const income=base.config.consistent?b.regularIncome:b.allIncome
  const setupLoot=use?income==null?null:income/n:0
  const noSample=canFog(base.r)&&fog!==usualFog(base.r)&&c.gross==null&&!base.own&&!c.basket
  const combine=(value,bankLoot)=>noSample||value==null||use&&bankLoot==null?null:value+(use?bankLoot/n:0)
  const allGross=combine(base.allGross,b.allIncome)
  const regularGross=combine(base.regularGross,b.regularIncome)
  const gross=base.config.consistent?regularGross:allGross
  const needsSplit=allGross!=null&&regularGross==null
  const setupSplit=use&&b.allIncome!=null&&b.regularIncome==null
  const cost=base.cost==null||setupCost==null?null:base.cost+setupCost
  const minutes=base.minutes==null?null:base.minutes+setupTime
  const net=cost==null||gross==null||!(minutes>0)?null:gross-cost
  const hourly=net==null||minutes<=0?null:net*60/minutes
  return {...base,base,gross,allGross,regularGross,needsSplit,setupSplit,...hourlyPair(allGross,regularGross,cost,minutes),cost,minutes,net,hourly,fog,use,setupCost,setupTime,setupLoot,noSample,
   missing:[...base.missing,...(use?b.missing:[])],caution:!!(base.caution||(use&&b.caution)),payouts:n,
   label:noSample?'Enter gross for this fog level':base.label,kind:noSample?'No sample':base.kind}
 }
 function rank(b,rows){
  const list=rows.filter(m=>m.r.id!=='grand-mirror').map(m=>project(m,b))
  list.sort((a,z)=>a.hourly==null?(z.hourly==null?0:1):z.hourly==null?-1:z.hourly-a.hourly)
  return list
 }
 function breakdown(m,b){
  if(m.r.id==='grand-mirror')return ''
  const a=project(m,b)
  if(a.noSample)return '<div class="gold small">No comparable sample at this fog level. Enter your gross and clear time.</div>'
  if(!a.fog)return ''
  if(!a.use)return '<div class="small fcInfo">200% Delirium · Your inputs already include Grand Mirror setup.</div>'
  return `<div class="fcBudget"><strong>200% fog · ${b.payouts} payout map${b.payouts===1?'':'s'} per mirror</strong>
   <div>Setup adds ${amt(a.setupCost)} and ${fmt(a.setupTime,2)} min per map${a.setupLoot?' · '+amt(a.setupLoot)+' setup loot':''}. Total time ${fmt(a.minutes,2)} min/map.</div>
   <div class="small">Before setup ${amt(m.hourly,2)}/h · ${b.missing.length?'Missing '+esc(b.missing.join(', ')):('Full bank '+amt(b.cost)+' · '+fmt(b.minutes)+' min')}</div></div>`
 }

 let settings=null
 function prefs(){return settings??=get(settingsKey,{})||{}}
 const without=()=>prefs().consistent===true
 const includeOtherRuns=()=>prefs().estimates===true
 const cutoffs=[5,10,15,25,50]
 const cutoff=()=>cutoffs.includes(prefs().threshold)?prefs().threshold:JACKPOT_DIV
 function cutoffPicker(id='jpCutoff'){
  return `<label class="riskCutoff">Jackpot cutoff<select id="${id}" title="Per item in Rankings, Consistency and Analytics">${cutoffs.map(x=>`<option value="${x}" ${x===cutoff()?'selected':''}>${x}+ Div</option>`).join('')}</select></label>`
 }
 function setCutoff(value){
  if(!cutoffs.includes(value))return
  prefs().threshold=value
  if(!put(settingsKey,prefs()))toast('Applied in memory. Local storage unavailable.')
  // A manual total can only be split at the threshold it was recorded for.
  if(page==='analytics')StrategyUI.invalidate()
 }
 function model(r,c=prefs()[r.id]||{}){return calculate(r,market,data.pins,data.history,{...c,threshold:cutoff(),consistent:without(),estimates:includeOtherRuns()})}
 function projections(){
  const b=setup()
  return rank(b,routes.filter(r=>r!==prepRoute).map(r=>model(r)))
 }
 // Reprice the same public sample at each market snapshot. This path never
 // includes character history, stash contents, pins or custom guide inputs.
 function marketRows(snapshot,fixedSample=true){
  const reference=r=>calculate(r,snapshot,{},[],{consistent:false,estimates:true,threshold:JACKPOT_DIV,fixedSample})
  const b=bank(snapshot,reference(prepRoute))
  return rank(b,routes.filter(r=>r!==prepRoute).map(reference)).map(row=>({...row,bank:b}))
 }
 function omit(id,omitted){saveOption(id,{...prefs()[id],omitted})}
 function analysisLink(a){
  const omitted=a.itemized?.drops.some(x=>x.omitted)
  return `<button class="link riskLink" data-risk="open" data-id="${a.r.id}" aria-label="Analyze consistency for ${esc(a.r.name)}">${omitted?'Edit exclusions':'Analyze'}</button>`
 }
 const div=(n,d=3)=>n==null?'—':fmt(n,d)
 const amt=(n,d=3)=>n==null?'—':div(n,d)+' Div'
 const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`
 function basis(m){
  return `${esc(m.label)} · ${amt(m.gross)} gross/${unitOf(m.r)} · ${fmt(m.minutes,2)} min/${unitOf(m.r)} · ${without()?'Without':'With'} jackpots`
 }
 function jackpotSwitch(){
  return `<div class="an-mode jpModes" role="group" aria-label="Rank by net Div per hour">
   <button type="button" data-estimate="jackpots" data-mode="all" aria-pressed="${!without()}">With jackpots</button>
   <button type="button" data-estimate="jackpots" data-mode="regular" aria-pressed="${without()}">Without jackpots</button></div>`
 }
 function splitHint(a){
  if(!a.needsSplit)return ''
  const help=[]
  if(a.base.needsSplit)help.push('Enter the jackpot value in Costs &amp; pace or add your own drop counts.')
  if(a.setupSplit)help.push('Split the setup loot in Edit setup or the fog-building guide.')
  return `<p class="small gold">Only total loot is known. ${help.join(' ')}</p>`
 }
 function compareRates(a){
  const delta=a.withHourly==null||a.withoutHourly==null?null:a.withHourly-a.withoutHourly
  return `<div class="jpPair">
   <span class="${without()?'':'jpChosen'}">With jackpots <b>${amt(a.withHourly,2)}/h</b></span>
   <span class="${without()?'jpChosen':''}">Without jackpots <b>${amt(a.withoutHourly,2)}/h</b></span>
   <span>Jackpot gains <b>${amt(delta,2)}/h</b></span>
   </div>${splitHint(a)}`
 }
 function badges(m){
  const tags=[]
  if(m.missing.length)tags.push(m.needsExtra?(isGrand(m.r)?'Enter island expenses':'Enter travel expenses'):'Missing prices')
  if(m.lines.some(x=>x.enabled&&!x.manual&&x.quote.matched==='irradiated-tablet-random'))tags.push('+1 modifier price only · verify secondary rolls')
  if(m.lines.some(x=>x.enabled&&!x.manual&&x.quote.matched===slug(x.name)))tags.push('Tablet type price · verify rolls')
  if(m.genericTablets)tags.push(m.lines.some(x=>!x.stone&&x.enabled&&!x.manual&&x.quote.source.includes('Reference'))?'Dated 10/10 prices':'10/10 samples')
  if(!m.lines[0].manual&&m.stone!=null)tags.push(m.lines[0].quote.source.includes('Reference')?'Reference waystone':'Base waystone')
  if(m.lines.some(x=>x.enabled&&(x.manual||x.quote.source==='Override')))tags.push('Price overrides')
  if(m.caution)tags.push('Check quote dates')
  return tags.map(esc).join(' · ')
 }
 function numbers(m){
  const showGross=isCatalyst(m.r)&&m.net==null&&m.gross!=null
  return `<div class="forecastNumbers">
   <div><span>Est. cost / ${unitOf(m.r)}</span><b>${amt(m.cost)}</b></div>
   ${showGross?`<div><span>${m.itemized?.unpriced.length?'Priced gross':'Gross'} / City</span><b>${amt(m.gross)}</b></div>`:`<div><span>Net / ${unitOf(m.r)}</span><b class="${tone(m.net)}">${amt(m.net)}</b></div>`}
   <div><span>${m.partial?'Partial net':m.scenario||m.approx?'Scenario net':'Expected net'} / hour</span><b class="${tone(m.hourly)}">${amt(m.hourly,2)}</b></div></div>`
 }
 function prepCost(m){
  if(m.r.id!=='grand-mirror')return ''
  const twice=m.cost==null?null:m.cost*2
  const ready=m.cost==null?null:m.upfront+2*(m.stone+m.extra)
  return `<div class="fcBudget"><strong>1 map ${amt(m.cost)} · 2 maps ${amt(twice)}</strong><br>${amt(ready)} to buy the set and supplies for both maps. You keep 8 uses on each tablet after two runs. Mirror discovery is separate.</div>`
 }
 function islandCosts(m,editing=false){
  if(!isGrand(m.r))return ''
  const q=name=>pricesFor(name,market,{})
  const book=q('Expedition Logbook'),liquid=q('Liquid Verisium'),stone=q('Waystone (Tier 15)')
  const tablet=fullQuote('islandTravelBase','Irradiated Tablet',market,10)
  const chain=m.r.id==='grand-chain'
  const share=book.div==null||stone.div==null||tablet.div==null?null:
   (10*book.div+22*(stone.div+3*tablet.div/10))/45
  const warning=[book,liquid,stone,tablet].some(x=>x.caution)
  // Sensitivity only. Never seed rankings or persist an assumed reroll count.
  const ready=chain&&m.needsExtra&&m.partial&&share!=null&&liquid.div>0&&m.stone!=null&&m.tablets!=null&&m.minutes>0&&m.allGross!=null&&!m.itemized?.unpriced.length
  const cases=ready?`<details class="geTrial"><summary>Compare 0, 3 or 6 rerolls per island</summary>
   <p class="small">What if the recorded loot stayed the same? These examples reprice the listed drops, including the travel haul. They use the current waystone and tablet costs plus the travel share. Exact rolls, failed travel crafts and unlisted sales can change the result.</p>
   <div class="geScenarios">${[0,3,6].map(n=>{
    const other=share+n*liquid.div,total=m.stone+m.tablets+other
    const rates=hourlyPair(m.allGross,m.regularGross,total,m.minutes)
    return `<div><b>${n} rerolls</b><span>${amt(total,3)} / island</span>
     <span>With · ${amt(rates.withHourly,2)}/h</span><span>Without · ${amt(rates.withoutHourly,2)}/h</span>
     ${editing?`<button type="button" data-ge-share="${+other.toFixed(6)}">Use ${amt(other,3)} extra</button>`:''}</div>`
   }).join('')}</div>
   <p class="small">With and without jackpots at ${cutoff()}+ Div each. This shows the cost of rerolls alone. Rerolls can also change the loot. ${editing?'Choosing an amount fills Other Div / island at today’s prices. Apply estimates to save it.':'Open Costs &amp; pace to use an example or enter actual spending.'}</p></details>`:''
  return `<div class="fcBudget"><strong>Other Div / island · ${editing||m.needsExtra?'required for net rates':amt(m.extra)}</strong>
   <p>Add the cost of Logbooks, travel waystones, travel tablet charges and Liquid Verisium used for rerolls. Divide by islands run. Enter this once under Other Div / island, or enter 0 if already accounted for.</p>
   <p class="small">Logbook ${amt(book.div,4)} · Liquid Verisium ${amt(liquid.div,6)} each · travel T15 base ${amt(stone.div,4)} · generic 10/10 Irradiated ${amt(tablet.div)}${warning?' · Check quotes':''}</p>
   ${chain?`<p class="small">Sample travel share ${amt(share,4)} per island before travel crafting and rerolls. This uses 10 books and 22 travel maps with a T15 base and three tablet charges each, divided by 45 islands. Replace generic prices with actual costs.</p>`:''}
   ${cases}<p class="small">Add expenses only once. Count only islands in the map field. Include all travel time and loot in the same run.</p></div>`
 }
 // These sensitivity checks never contribute to a forecast, history or an alert.
 function lightScenario(a){
  if(a.r.id!=='abyss'||!a.usingSample||a.noSample||a.hourly==null||a.itemized?.unpriced.length)return ''
  const light=a.itemized?.drops.find(x=>x.name==='Omen of Light')
  if(!(light?.value>0)||light.qty<=.05)return ''
  const perHour=count=>amt(a.hourly+(count/100-light.qty)*light.price*60/a.minutes,2)+'/h'
  return `<details class="fcBudget"><summary>What if fewer Omens of Light drop?</summary>
    <p>The active sample found ${fmt(light.count)} in ${fmt(light.maps)} maps. A broader Ulaman review counted ten in 200 maps. Those runs can overlap, so this comparison only changes the Light count.</p>
    <p>At ${amt(light.price,2)} each, keeping all other loot, pace and costs fixed, <b>five per 100 gives ${perHour(5)}</b>. Zero gives ${perHour(0)}.</p>
    <p class="small">${link(GUIDE_LINKS.lightRates[1],'Compare Ulaman and Amanamu samples')} · The ranking keeps the active sample’s count.</p></details>`
 }
 function scoutScenario(a,b){
  if(!a.use||a.noSample||a.hourly==null||!b.plan.payouts||!b.plan.scoutMinutes)return ''
  const cases=[10,20].filter(n=>n!==b.plan.scouts).map(n=>{
   const sim=project(a.base,bank(market,b.push,{...b.plan,scouts:n}))
   return sim.hourly==null?'':`<div><b>${n} scouting maps</b> · ${amt(sim.hourly,2)}/h · ${fmt(sim.minutes,2)} min per payout map</div>`
  }).join('')
  if(!cases)return ''
  return `<details class="fcBudget"><summary>How a longer Grand Mirror hunt changes net Div/h</summary>
   <p>Your plan assumes ${b.plan.scouts} scouting maps. ${link(GUIDE_LINKS.longScout[1],'One reported hunt range')} is 10–20. These examples keep scouting speed, total setup loot, fog-building and payout count fixed.</p>
   ${cases}<p class="small">Use Edit setup to enter your own hunt. These examples leave your plan unchanged.</p></details>`
 }
 // DevilCat’s independent batch. Value only its outputs, without currency or map loot.
 const giftOutputs={'Flesh Catalyst':83,'Neural Catalyst':63,'Adaptive Catalyst':56,"Uul-Netol's Catalyst":29,"Xoph's Catalyst":49,"Tul's Catalyst":52,"Esh's Catalyst":48,"Chayula's Catalyst":26,'Carapace Catalyst':60,'Reaver Catalyst':30,'Sibilant Catalyst':17,'Skittering Catalyst':14,'Necrotic Catalyst':36}
 function giftScenario(){
  const items=Object.entries(giftOutputs).map(([item,n])=>({n,...pricesFor(item,market,data.pins)}))
  const missing=items.filter(x=>x.div==null).length
  const gross=items.reduce((t,x)=>t+x.n*(x.div??0),0)
  const result=missing?`Missing ${missing} of 13 Catalyst prices. Refresh prices to calculate the comparison.`:
   `The output is worth <b>${amt(gross,2)}</b>, or <b>${amt(gross/164,3)} per gift</b> before Hiveblood and processing time. If a gift sells for more, selling it beats this sample’s gross conversion value. ${items.some(x=>x.caution)?'Check the quote dates.':''}`
  return `<details class="fcBudget"><summary>Sell Lavish Wombgifts or convert them?</summary><p>${result}</p>
    <p class="small">${link(GUIDE_LINKS.catBatch[1],'DevilCat’s separate batch')} used 164 gifts and 91,000 Hiveblood. This independent comparison adds no loot to the City forecast. Check the amount required on your own gifts.</p></details>`
 }
 function panel(r){
  const m=model(r),b=setup(),a=project(m,b)
  return `<div class="panel farmForecast">
    <div class="row"><h3>${isGrand(r)?'Island economics':'Map economics'}</h3><div class="hl">${lootButton(r)}<button class="link" data-estimate="${r.id}">Costs &amp; pace</button><button class="link" data-estimate="compare">Compare all</button></div></div>
    <div class="jpLocal">${jackpotSwitch()}${cutoffPicker()}</div>
    ${r.id!=='grand-mirror'&&m.itemized?.drops.some(x=>x.omitted)?analysisLink(a):''}
    ${r.id==='mainland'?`<p><strong>${m.approx?'Time your first ten maps':fmt(60/m.minutes,1)+' maps/hour'}</strong> · Include loading and time spent choosing the next map. The default covers a white T15 per map, including towers. In Costs &amp; pace, add the average extra cost of tower upgrades and any tablets under Other Div / map.</p>`:''}
    ${numbers(a)}${splitHint(a)}${lightScenario(a)}${scoutScenario(a,b)}${isCatalyst(r)?giftScenario():''}
    ${(travelRequired(r)||['nuke-breach-juiced','abyss-mirrors'].includes(r.id))&&m.usingSample?`<p class="small">${esc(m.note)} ${sourceLinks(m)}</p>`:''}
    ${islandCosts(m)}${prepCost(m)}${breakdown(m,b)}
    <div class="small">${a.use?'Farm only · ':''}${a.noSample?'Update loot in Costs &amp; pace':basis(m)}</div>
    <div class="small fcParts">Tablets ${amt(m.tablets)} · Waystone ${amt(m.stone)}${m.extra?' · Other '+amt(m.extra):''}</div>
    ${m.lines.some(x=>!x.stone&&x.enabled)?`<div class="small">Full tablet set upfront <strong>${amt(m.upfront)}</strong> · 10/10 standard · 1/1 single-use</div>`:''}
    ${m.missing.length?`<p class="small gold">Known subtotal ${amt(m.subtotal)}/${unitOf(m.r)}. Enter a price for ${esc([...new Set(m.missing)].join(', '))} or refresh quotes.</p>`:''}
    ${r.id==='grand-mirror'&&!m.own&&m.label.startsWith('Setup budget')?'<p class="small">No loot credited yet. Log the setup or enter an average in Costs &amp; pace.</p>':''}
    ${m.scenario?`<p class="small">Scenario · ${esc(m.note)}</p>`:''}
    <div class="row fcNote"><span class="small ${m.caution?'gold':''}">${badges(m)}${m.genericTablets?' · Exact rolls can cost more.':''}</span>
    ${a.fog||r.id==='grand-mirror'?'<button class="link" data-estimate="bank">Edit setup</button>':''}
    <button class="link" data-estimate="refresh"  ${fetching?'disabled':''}>${fetching?'Checking…':'Refresh prices'}</button></div>
   </div>`
 }

 function quoteInfo(x){
  const q=x.quote
  const unit=q.amount?' · '+fmt(q.amount,3)+' '+formats[q.unit]:''
  const date=q.time?String(q.time).slice(0,10):''
  const title=q.sourceUrl?link(q.sourceUrl,q.source):esc(q.source)
  const info=[date,q.baseBucket,q.roll].filter(Boolean).map(esc).join(' · ')
  return `<div class="small">${title}${unit}${info?' · '+info:''}</div>`
 }
 function lineHTML(x,m){
  const {key,stone,entry,manual,uses,shop}=x
  const name=esc(x.name),full=uses+'/'+uses
  const rolls=shop.rolls.map(f=>f.min+' '+f.label).join(' · ')
  const label=stone?'Ready-to-run price':'Price per '+full+' tablet'
  const craft=stone&&m.recipeRows.length?`<div class="small">Per attempt · ${m.recipeRows.map(y=>y.n+'× '+esc(y.name)).join(' + ')} (${amt(m.craft,4)})</div>`:''
  return `<div class="fcLine">
   <div class="fcProduct"><strong>${x.count}× ${name}</strong> ${stone?'':`<span class="fcCharge">${full}</span>`}
    ${x.optional?`<label class="inline"><input id="fcOn-${key}" type="checkbox" ${x.enabled?'checked':''}>Include optional tablet</label>`:''}
    <div class="small">${esc(rolls)}</div>
    <div class="small">${link(shop.target,stone?'Base waystones ↗':'PoE 2 Trade ↗')} · ${stone?'Base':'Full tablet'} ${amt(x.quote.div,4)} each</div>
    ${stone?SetupTable.wayLinks(m.r.id,true):''}
    ${quoteInfo(x)}${craft}
   </div>
   <div><label for="fcPrice-${key}">${label}</label>
    <div class="fcPrice"><input type="number" step="any" min="${stone?0:0.0000001}" max="100000000" placeholder="Auto" id="fcPrice-${key}" value="${manual?entry.amount:''}">
    <select id="fcUnit-${key}" aria-label="${name} price currency">${Object.entries(formats).map(([k,v])=>`<option value="${k}" ${x.unit===k?'selected':''}>${v}</option>`).join('')}</select></div>
    ${stone?'':`<label class="inline small" id="fcCheck-${key}" ${manual?'':'hidden'}><input type="checkbox" id="fcFull-${key}" ${manual?'checked':''}>I verified ${full} uses</label>`}
    ${manual?`<div class="small">Saved ${stamp(entry.time)}</div>`:''}
   </div>
   <strong id="fcCost-${key}">${x.enabled?amt(x.cost,4):'Off'}</strong>
  </div>`
 }
 function field(id,label,value,placeholder,min=0){
  return `<label>${label}<input type="number" step="any" min="${min}" max="1000000" placeholder="${esc(placeholder)}" id="fc-${id}" value="${esc(value)}"></label>`
 }
 function totals(m){
  const b=setup(),a=project(m,b)
  return numbers(a)+compareRates(a)+prepCost(m)+breakdown(m,b)+`<div class="small">Full tablets upfront ${amt(m.upfront)} · Tablets per ${unitOf(m.r)} ${amt(m.tablets)} · Waystone ${amt(m.stone)} · Other ${amt(m.extra)} · ${a.minutes>0?fmt(60/a.minutes,1):'—'} payout ${unitOf(m.r)}s/h</div>
   ${m.missing.length?`<div class="gold small">Known subtotal ${amt(m.subtotal)}/${unitOf(m.r)}. Missing ${esc([...new Set(m.missing)].join(', '))}.</div>`:''}
   <div class="small">${a.noSample?'Different fog level · enter matching income':basis(m)} · ${badges(m)}</div>
   <div class="small">${esc(m.note)} ${sourceLinks(m)}</div>`
 }
 function editor(r){
  const config={...prefs()[r.id]}
  if((config.splitAt??legacySplitAt)!==cutoff())delete config.jackpot
  const m=model(r,config),auto=model(r,{...config,gross:undefined})
  const form=`<form class="forecastEditor" id="fcForm">
   <h3>${esc(r.name)}</h3>
   ${r.id==='mainland'?'<p class="small">Divide any T16 premium above the T15 base, Transmutations and optional tablets by all maps run. Enter this once under Other Div / map.</p>':`<p class="small">Use the full asking price for one fresh tablet. Each standard tablet covers 10 maps. A single-use unique is consumed in one. Only confirmed full listings count. Leave inputs blank for automatic estimates.</p>`}
   ${islandCosts(m,true)}
   ${travelRequired(r)&&!isGrand(r)?'<div class="fcBudget"><strong>Include travel in this route</strong><p>Divide all connector costs by the number of payout maps. Enter that share under Other Div / map, or 0 when already included. Use total elapsed minutes per payout map including travel, processing and sales.</p></div>':''}
   ${config.basket?'<p class="small">Your drop list supplies automatic gross. A fixed gross input overrides it until cleared.</p>':''}
   <p class="small">The default base is T15. For T16, enter your ready-to-run cost or add only the premium under Other Div / ${unitOf(r)}. Count it once. The estimate assumes one attempt unless adjusted. ${r.id==='grand-chests'?'A white base needs only an Orb of Alchemy.':'A Vaal Orb does not guarantee eight modifiers.'} Use the actual ready-to-run price for a purchased stone or enter the average attempts per usable stone.</p>
   <div class="fcHeads"><span>Market estimate per item</span><span>Your price override</span><span>Per ${unitOf(r)}</span></div>
   ${m.lines.map(x=>lineHTML(x,m)).join('')}
   <p class="small fcInfo">Trade links filter for full uses. Automatic prices can be single-modifier floors or samples with different rolls. POE2FUN samples refresh up to hourly, POE2WAY bases every three hours. Dated references stay fixed in their original currency. Check exact modifiers before buying.</p>
   <div class="fcInputs">
    ${field('gross','Gross incl. jackpots / '+unitOf(r),config.gross,auto.allGross==null?'Enter loot':+auto.allGross.toFixed(4),-1000000)}
    ${field('minutes','Minutes / '+unitOf(r),config.minutes,auto.minutes==null?'Enter time':+auto.minutes.toFixed(2),0.01)}
    ${field('extra','Other Div / '+unitOf(r),config.extra,travelRequired(r)?'Required for net':0)}
    ${m.recipeRows.length?field('attempts','Attempts per usable stone',config.attempts,1,1):''}
   </div>
   ${canFog(r)?`<div class="fcFogControls">
   ${r.tab==='city'?'<b>200% Delirium</b>':`<label class="inline"><input type="checkbox" id="fcFog" ${activeFog(r,config)?'checked':''}>200% Delirium</label>`}
   <label class="inline" id="fcCombined" ${activeFog(r,config)?'':'hidden'}><input type="checkbox" id="fcIncluded" ${config.included?'checked':''} ${!m.own&&!config.basket&&config.gross==null?'disabled':''}>My gross, costs and time already include setup</label>
   <div class="small">Use matching loot and pace for the chosen fog level. The ranking automatically includes setup once unless already counted in your inputs.</div></div>`:''}
   <div class="jpManual" id="fcSplit" ${m.itemized?'hidden':''}>
   ${field('jackpot','Jackpot Div / '+unitOf(r),config.jackpot,'Unknown')}
   <p class="small">How much of the gross came from items worth ${cutoff()}+ Div each? Enter the average per ${unitOf(r)}, 0 if none, or leave blank if unknown. This split stays fixed when prices change.</p></div>
   <div class="small">${m.recipeRows.length?'Crafting assumes the listed materials. Enter the ready-to-run price to replace base, crafting and failed attempts. ':''}${travelRequired(r)?'Include the full travel leg.':r.id==='abyss-mirrors'?'This route uses ordinary Delirium.':'Include travel outside the Grand Mirror cycle.'} Use loot before expenses to avoid deducting supplies twice.</div>
   <div id="fcTotals" aria-live="polite">${totals(m)}</div>
   <div class="btnrow"><button type="button" id="fcReset" class="link">Reset this strategy</button>
    <button type="button" id="fcCancel">Cancel</button><button type="submit" class="primary">Apply estimates</button></div>
   <div class="small fcFoot">${scope?'Saved on this PC.':'Guest settings last until reload.'} Estimates leave session results and reports unchanged.</div>
  </form>`
  show('Costs & pace',form,true)
  const done=()=>closeModal()
  const save=c=>{
   if(c)prefs()[r.id]=c
   else delete prefs()[r.id]
   if(!put(settingsKey,prefs()))toast('Applied in memory. Local storage unavailable.')
   StrategyUI.display(true);done()
  }
  function read(){
   const fields={items:{},splitAt:cutoff()}
   if(config.omitted)fields.omitted=config.omitted
   if(config.basket)fields.basket=config.basket
   if(config.skipBoss)fields.skipBoss=true
   for(const key of ['gross','minutes','extra',...(m.recipeRows.length?['attempts']:[])]){
    const el=$('fc-'+key)
    if(el.value!==''&&el.validity.valid)fields[key]=el.valueAsNumber
   }
   if(canFog(r)){
    fields.fog=r.tab==='city'||$('fcFog').checked
    $('fcCombined').hidden=!fields.fog
    $('fcIncluded').disabled=!m.own&&!config.basket&&fields.gross==null
    fields.included=fields.fog&&!$('fcIncluded').disabled&&$('fcIncluded').checked
   }
   const split=$('fc-jackpot')
   const automatic=fields.gross==null
   $('fcSplit').hidden=split.disabled=!!(automatic&&auto.itemized)
   split.max=Math.max(0,fields.gross??auto.allGross??1000000)
   if(!split.disabled&&split.value!==''&&split.validity.valid)fields.jackpot=split.valueAsNumber
   for(const {key,stone,uses,entry,optional} of m.lines){
    const price=$('fcPrice-'+key),unit=$('fcUnit-'+key).value
    const item=fields.items[key]={}
    if(optional)item.enabled=$('fcOn-'+key).checked
    if(!stone){
     $('fcCheck-'+key).hidden=!price.value
     const check=$('fcFull-'+key)
     check.required=!!price.value
     if(!price.value)check.checked=false
     if(!check.checked)continue
     item.confirmed=true;item.uses=uses
    }
    if(price.value!==''&&price.validity.valid){
     if(stone)item.endgame=true
     item.amount=price.valueAsNumber;item.unit=unit
     item.time=entry.amount===item.amount&&entry.unit===unit?entry.time:Date.now()
    }
   }
   return fields
  }
  if(isGrand(r))$('fcForm').onclick=e=>{
   const share=e.target.dataset?.geShare
   if(share!==undefined&&Number.isFinite(Number(share))&&Number(share)>=0){
    $('fc-extra').value=share
    $('fcForm').oninput({target:$('fc-extra')})
    $('fc-extra').focus()
   }
  }
  $('fcForm').oninput=e=>{
   if(e.target.id==='fc-gross')$('fc-jackpot').value=''
   for(const x of m.lines)if(!x.stone&&['fcPrice-'+x.key,'fcUnit-'+x.key].includes(e.target.id))$('fcFull-'+x.key).checked=false
   const preview=model(r,read())
   for(const x of preview.lines)$('fcCost-'+x.key).textContent=x.enabled?amt(x.cost,4):'Off'
   if(m.recipeRows.length)$('fc-attempts').disabled=preview.lines[0].manual
   $('fcTotals').innerHTML=totals(preview)
  }
  if(m.recipeRows.length)$('fc-attempts').disabled=m.lines[0].manual
  $('fc-jackpot').disabled=!!m.itemized
  $('fc-jackpot').max=Math.max(0,m.allGross??1000000)
  $('fcForm').onsubmit=e=>{e.preventDefault();const next=read();if(e.target.reportValidity())save(next)}
  $('fcReset').onclick=()=>save(null)
  $('fcCancel').onclick=done
 }

 let group='all'
 const groups={all:'All farms',standard:'Mainland',city:'200% City',catalysts:'City Breach',nuke:'Nuke',grand:'Grand Expedition'}
 const groupOf=r=>r.tab||'standard'
 function summary(b){
  const p=b.plan
  return `<div class="fcBankHead"><div><div class="eyebrow">Grand Mirror · 200% Delirium</div>
   <strong>${fmt(b.minutes)} min · ${amt(b.cost)} per fog bank</strong>
   <div class="small">${p.scouts} scouting maps · ${p.activation} activation · ${p.push} fog-building maps · ${p.payouts} payout maps</div></div>
   <div><b>${fmt(b.minutes/b.payouts)} min + ${amt(b.cost==null?null:b.cost/b.payouts)} per payout map</b>
   <div class="small">${b.income==null?'Setup loot unavailable':b.income?amt(b.income)+' setup loot per bank':'Zero setup loot assumed'}${b.missing.length?' · Missing '+esc(b.missing.join(', ')):''}</div></div>
   <button data-estimate="bank">Edit setup</button></div>`
 }
 // Keep comparison rules local to Rankings. Alerts and analysis still receive
 // the full set of forecasts in net-rate order.
 let comparableOnly=true
 function comparisonIssue(a,b){
  if(a.needsExtra)return isGrand(a.r)?'Enter island expenses':'Enter travel expenses'
  if(a.partial)return isCatalyst(a.r)?'City sample excludes travel':isGrand(a.r)?'Partial island sample':'Partial sample · unitemised loot'
  if(a.cost==null||a.missing.length)return 'Missing costs'
  if(a.noSample)return 'No matching fog sample'
  if(a.usingSample&&a.gross==null&&a.r.id==='abyss-mirrors')return 'Enter itemised loot'
  if(a.approx||!(a.minutes>0))return 'Time a run first'
  if(a.usingSample&&a.r.id==='castle')return 'Resupply time and costs excluded'
  if(a.usingSample&&a.itemized?.maps===1&&Object.keys(examples[a.r.id]?.loot||{}).length===1)return 'Raw Divine midpoint'
  if(a.itemized?.unpriced.length||a.use&&b.plan.push&&b.push.itemized?.unpriced.length)return 'Some drops unpriced'
  if(!Number.isFinite(a.hourly))return a.needsSplit?'Jackpot split needed':'No rate available'
  if(a.scenario&&a.r.id==='city-mixed')return 'Untimed City loot estimate'
  if(a.scenario)return a.itemized?'Example reward':'No item counts'
  if(a.usingSample&&a.itemized?.drops.every(x=>x.type==='proxy'||x.category==='raw'))return 'Only raw Divines counted in source'
  return ''
 }
 function board(){
  const b=setup()
  const sorted=rank(b,routes.filter(r=>group==='all'||groupOf(r)===group).map(r=>model(r)))
  const issue=new Map(sorted.map(a=>[a,comparisonIssue(a,b)]))
  const eligible=sorted.filter(a=>!issue.get(a))
  const rows=comparableOnly?[...eligible,...sorted.filter(a=>issue.get(a))]:sorted
  const leaders=comparableOnly?eligible:sorted.filter(a=>Number.isFinite(a.hourly))
  const top=leaders[0]
  const subtitle=top?`<strong>${esc(top.r.name)}</strong><span>${amt(top.hourly,2)}/h</span>`:comparableOnly?'No comparable runs':'No estimates available'
  const regular=without()
  const comparable=rows.filter(x=>x.withoutHourly!=null&&x.withHourly!=null)
  const changed=comparable.filter(x=>x.withHourly-x.withoutHourly>1e-8).length
  const unknown=rows.filter(x=>x.needsSplit).length
  const coverage=comparable.length?(changed?changed+' of '+comparable.length+' with jackpot gains.':'No identified jackpots in '+comparable.length+' '+(comparable.length===1?'paired rate.':'paired rates.')):'No paired rates available.'
  const heading=(label,active)=>`<th${active?' aria-sort="descending"':''}>${label} jackpots<br>Net Div/h</th>`
  const hasRefs=rows.some(m=>m.lines.some(x=>x.enabled&&!x.manual&&/Reference|Cached/.test(x.quote.source)))||
   (rows.some(x=>x.use)&&(/Reference|Cached/.test(b.tablet.source)||b.push.lines.some(x=>/Reference|Cached/.test(x.quote.source))))
  const labels=groups,unit=group==='grand'?'island':'map'
  return `<div class="rankBoard">
   <div class="row rankHead"><div><h2>Expected net Div/hour</h2><div class="small">Estimates, highest first · Includes Grand Mirror time and costs on 200% runs</div></div>
   <div class="hl"><span class="small">${market.checked?esc(market.source||'Market')+' · '+stamp(market.checked):'Reference prices'}</span>
   ${typeof WaystoneNotes==='undefined'?'':WaystoneNotes.review()}
   <button data-estimate="refresh" ${fetching?'disabled':''}>${fetching?'Checking…':'Refresh prices'}</button></div></div>
   <div class="row rankPick"><div class="hl" role="group" aria-label="Filter strategies">${Object.entries(groups).map(([k,v])=>`<button data-estimate="filter" data-group="${k}" aria-pressed="${group===k}">${v}</button>`).join('')}</div>
   <div class="hl rankLeader" role="status"><small>Top ${regular?'without':'with'} jackpots</small>${subtitle}</div></div>
   <div class="row rankPick">
    <div class="hl" role="group" aria-label="Ranking quality">
     <button data-estimate="quality" data-quality="comparable" aria-pressed="${comparableOnly}">Comparable runs</button>
     <button data-estimate="quality" data-quality="all" aria-pressed="${!comparableOnly}">All estimates</button>
    </div>
    <span class="small" role="status">${leaders.length} of ${rows.length} ranked · ${comparableOnly?'Rough estimates follow without a rank.':'Includes rough estimates with a rate.'}</span>
   </div>
   ${['grand','catalysts'].includes(group)?'':summary(b)}
   ${rows.some(x=>isGrand(x.r))?'<p class="small">Grand Expedition uses one island as a payout map. Include its share of travel time, loot, Logbooks and rerolls. Select a strategy to enter island expenses.</p>':''}
   <div class="rankNote jpBar"><div class="jpLocal"><b>Rank by</b>${jackpotSwitch()}${cutoffPicker()}</div>${estimateSwitch()}</div>
   <div class="small jpSummary" role="status">${coverage} ${unknown?`<span class="gold">${unknown} ${unknown===1?'needs':'need'} a loot split.</span> `:''}Select gross loot to inspect drops or a strategy to edit costs.</div>
   <div class="table"><table class="rankTable"><thead><tr><th>Rank &amp; strategy</th>${heading('With',!regular)}${heading('Without',regular)}<th>Before setup<br>Div/h</th><th>Gross loot<br>Div/${unit}</th><th>Total cost<br>Div/${unit}</th><th>Total time<br>min/${unit}</th><th>Setup share<br>Div · min</th><th>Full set<br>Div</th></tr></thead>
   <tbody>${rows.map((a,i)=>{
    const r=a.r
    const band=groupOf(r),name=r.title||r.name
    const before=a.noSample||a.fog&&!a.use?null:a.base.hourly
    const tag=isGrand(r)?' · per island':isCatalyst(r)?' · no fog':r.id==='abyss-mirrors'?' · ordinary fog':a.fog?' · 200%':''
    const state=a.use?(a.missing.length?'Check setup':div(a.setupCost)+' · '+div(a.setupTime,2)):a.fog?'In inputs':'—'
    const reason=issue.get(a)
    const rank=i<leaders.length?i+1:'—'
    const stone=((typeof Community!=='undefined'&&Community.preset?.(r.id))||STONE_PRESETS[STONE_BY_GUIDE[r.id]]).summary
    const caveats=[a.lines.some(x=>x.enabled&&!x.manual&&x.quote.matched==='irradiated-tablet-random')?'+1 modifier price only':'',a.lines.some(x=>x.enabled&&!x.manual&&x.quote.matched===slug(x.name))?'Tablet type price':'',a.pace?'Pace from another run':'',a.itemized?.drops.some(x=>x.type==='proxy')?'Supplemented loot':''].filter(Boolean)
    const craftEstimate=!a.lines[0].manual&&a.recipeRows.length>0
    const delta=a.withHourly==null||a.withoutHourly==null?null:a.withHourly-a.withoutHourly
    const difference=a.needsSplit?(a.setupSplit?'Setup split needed':'Needs split'):delta==null?'Unavailable':delta>1e-8?(delta<.01?'−<0.01':'−'+div(delta,2))+' Div/h':'No change'
    const splitTarget=a.setupSplit?(b.plan.loot&&b.plan.lootJackpot==null?'bank':'grand-mirror'):r.id
    const cell=(v,selected,label,note)=>`<td class="jpRate ${selected?'fcResult '+tone(v):''}" data-label="${label} jackpots · Est. Div/h"><strong>${reason&&v!=null?'≈':''}${div(v,2)}</strong><small class="${label==='Without'&&(a.needsSplit||delta>1e-8)?'jpImpact':''}">${a.needsSplit&&label==='Without'?`<button class="link splitLink" data-estimate="${splitTarget}" data-focus-split="1" aria-label="Enter jackpot split for ${esc(r.name)}">${esc(note)}</button>`:esc(note)}</small></td>`
    return `<tr class="group-${band}" data-place="${rank}" data-quality="${reason?'rough':'comparable'}"><td>
     <div class="fcRoute"><span class="fcNumber">${rank}</span><div>
     <small class="fcRegion">${labels[band]}${tag}</small>
     <button class="link" data-estimate="${r.id}" data-back="rankings">${esc(name)}</button>
     <small>${reason?'<span class="gold">'+esc(reason)+'</span>':esc(a.label)}</small>
     <small>${esc(stone)}</small>
     <small><button class="link" data-plan="${r.id}" aria-label="Open guide for ${esc(r.name)}">Guide</button> · ${analysisLink(a)}</small></div></div></td>
     ${cell(a.withHourly,!regular,'With',[a.kind==='History'?'From your runs':a.kind,...caveats].join(' · '))}
     ${cell(a.withoutHourly,regular,'Without',difference)}
     <td data-label="Before setup, Div/h">${div(before,2)}</td><td data-label="Gross Div/${unitOf(r)}" class="dropValue">${lootButton(r,a.needsSplit&&regular?'View loot':div(a.gross,2))}<small>${a.noSample?'No sample':a.itemized?.unpriced.length?'Partial prices':a.itemized?.omens?'Omens '+div(a.itemized.omens,2):a.itemized?'View loot':a.kind==='Custom'?'Fixed gross':isGrand(r)?'Enter loot':'All loot'}</small></td>
     <td data-label="Total Div/${unitOf(r)}">${div(a.cost)}${craftEstimate&&a.cost!=null?'<small>Est. crafting</small>':''}</td><td data-label="Minutes/${unitOf(r)}">${div(a.minutes,2)}</td>
     <td data-label="Setup Div · min">${state}</td><td data-label="Full set, Div">${div(a.upfront)}</td></tr>`
   }).join('')}</tbody></table></div>
   <div class="rankFoot small"><b>How to read the ranking</b>
   <p>Rates are projections at current ledger prices. Comparable runs need a timed pace, priced loot and complete cost inputs. The ≈ sign marks rough estimates. All estimates also ranks incomplete samples and scenarios when a rate is available. Use the guide for waystone targets and the strategy name to enter actual prices or pace.</p>
   <p>Choose the rate to sort by. Gross loot and before-setup earnings follow that choice. Without jackpots removes positive gains on individual items worth at least ${cutoff()} Div at current prices. A stack of ${cutoff()} Divine Orbs still counts. Costs, losses, adjustments and bundled sale proceeds stay in both views.</p>
   <p>A smaller gap means less reliance on identified jackpots. Identical estimates can still vary from run to run. A farm marked “Needs split” has only total loot. Select its name to enter the jackpot portion or use the loot breakdown to add item counts. Until then it has no rank without jackpots.</p>
   <p>Turn on “Drops from other runs” to estimate missing categories. A sample that counts only raw Divines stays unranked in Comparable runs even with those extras. ${hasRefs?'Some tablets use dated full-use prices.':''}</p>
   <p>Net Div/h uses gross loot less expenses, divided by total hours. Each 200% farm shares scouting, activation and fog building across the payout maps in its bank. “Before setup” uses the same loot and pace without that overhead. Castle time assumes supplies on hand.</p>
   <p>Repriced rows value reported items at current rates. Modelled rows also include drops from other runs. Scenarios use examples or historical all-loot totals. A partial price means unpriced loot is excluded. Missing costs leave a row unranked. Your timed runs with map counts replace samples unless you set custom loot.</p>
   <p>Full set shows the upfront farm tablets only. Each 10/10 tablet contributes one tenth per map. Single-use uniques are spent in full. Waystone estimates cover a base and crafting attempts. A premium roll may cost more. Enter the ready-to-run price in Costs &amp; pace to replace that estimate.</p>
   <button class="link" data-estimate="grand-mirror" data-back="rankings">Edit fog-building maps</button> · <a href="#strategies/city/grand-mirror">Open setup guide</a></div>
  </div>`
 }
 function bankSummary(b){
  const p=b.plan
  const rows=[['Scouting',p.scouts,p.scoutMinutes*p.scouts,b.huntCost],['Activation',p.activation,p.activationMinutes*p.activation,b.placementCost],['Build to 200%',p.push,b.push.minutes*p.push,b.pushCost],['Other','—',p.overhead,p.extra],['Total per bank','',b.minutes,b.cost]]
  return `<div class="table"><table><thead><tr><th>Stage</th><th>Maps</th><th>Min</th><th>Cost</th></tr></thead><tbody>${rows.map(([title,n,t,c])=>`<tr><td>${title}</td><td>${n}</td><td>${fmt(t,2)}</td><td>${amt(c)}</td></tr>`).join('')}</tbody></table></div>
  <div class="fcBudget">Per payout map · <b>${amt(b.cost==null?null:b.cost/p.payouts)}</b> cost · <b>${fmt(b.minutes/p.payouts)} min</b> · ${amt(b.income==null?null:b.income/p.payouts)} setup loot</div>
  ${b.missing.length?`<div class="gold">Missing ${esc(b.missing.join(', '))}</div>`:''}`
 }
 function bankEditor(){
  const saved=prefs().bank||{},b=setup(),p=b.plan
  const field=(key,label,max=1000,min=0,step='any')=>`<label>${label}<input id="bm-${key}" type="number" value="${esc(p[key])}" min="${min}" max="${max}" step="${step}" required></label>`
  show('Grand Mirror setup',`<form id="bmForm" class="forecastEditor">
    <p>Split one fog bank across the maps you actually farm at 200%. If you only run one City before moving on, set payout maps to one.</p>
    <div class="fcInputs">
     ${field('payouts','Payout maps per bank',100,1,1)}
     ${field('scouts','Scouting maps',100,0,1)}
     ${field('scoutMinutes','Minutes per scout')}
     ${field('activation','Activation maps (0 or 1)',1,0,1)}
     ${field('activationMinutes','Minutes to activate')}
     ${field('push','Fog-building maps',30,0,1)}
     ${field('overhead','Extra min per bank')}
     ${field('extra','Extra Div per bank')}
     ${field('loot','Scouting + activation loot (Div)')}
    </div>
    <div id="bmSplit" class="jpManual" ${p.loot?'':'hidden'}>
     <label>Jackpot Div per bank<input id="bm-jp" type="number" min="0" step="any" max="${p.loot}" value="${esc(p.lootJackpot)}" placeholder="Unknown" ${p.loot?'':'disabled'}></label>
     <p class="small">Enter the part of scouting and activation loot from items worth ${cutoff()}+ Div each. Enter 0 for none or leave blank if unknown. The fog-building maps are counted separately.</p>
    </div>
    <div class="small">Set scouting to 0 if the mirror is already found. For placed fog, also set activation to 0. If the bank is already at 200%, set fog-building maps to 0.</div>
    <div class="fcLine bankQuote"><div>
    <b>10/10 Delirium Tablet</b> · ${amt(b.tablet.div)} each · ${link(SHOP.scouting.target,'Trade')}
    ${quoteInfo({quote:b.tablet})}
    <div class="small">Each scout uses a T15 (${amt(b.scout.div)}) and one tablet charge. Activation uses one T15 (${amt(b.mirror.div)}). Enter any extras above.</div></div>
    <div><label>Full tablet price in Div<input id="bm-price" type="number" step="any" min="0.000001" max="100000" value="${esc(saved.confirmed?saved.price:'')}" placeholder="Auto"></label>
    <label class="inline"><input id="bm-full" type="checkbox" ${saved.confirmed?'checked':''}>Verified 10/10</label></div></div>
    <div class="small">Each fog-building map uses your Grand Mirror guide estimate of ${amt(b.push.cost)}, ${fmt(b.push.minutes)} minutes and ${amt(b.push.gross)} loot. Adjust it separately under Costs &amp; pace in the setup guide.</div>
    <div id="bmTotals" aria-live="polite">${bankSummary(b)}</div>
    <p class="small fcInfo">Assumptions are editable. Five payout maps can include different farms in the same fog. Mirror discovery varies. ${link(sources.fog,'Fog bank guide')}</p>
    <div class="btnrow"><button type="button" id="bmReset" class="link">Reset setup</button><button type="button" id="bmCancel">Cancel</button><button type="submit" class="primary">Apply setup</button></div></form>`,true)
  function read(){
   const c={splitAt:cutoff()}
   for(const key of Object.keys(defaults)){
    const el=$('bm-'+key)
    if(el.validity.valid)c[key]=el.valueAsNumber
   }
   const split=$('bm-jp')
   $('bmSplit').hidden=split.disabled=!c.loot
   split.max=c.loot||0
   if(c.loot&&split.value!==''&&split.validity.valid)c.lootJackpot=split.valueAsNumber
   const val=$('bm-price'),full=$('bm-full')
   full.required=!!val.value
   if(val.value&&val.validity.valid&&full.checked)Object.assign(c,{price:val.valueAsNumber,uses:10,confirmed:true})
   return c
  }
  function update(c){
   prefs().bank=c
   if(!put(settingsKey,prefs()))toast('Local storage unavailable. Applied in memory.')
   StrategyUI.display(true);closeModal()
  }
  $('bmForm').oninput=e=>{
   if(e.target.id==='bm-loot')$('bm-jp').value=''
   if(e.target.id==='bm-price')$('bm-full').checked=false
   $('bmTotals').innerHTML=bankSummary(setup(read()))
  }
  $('bmForm').onsubmit=e=>{e.preventDefault();const c=read();if(e.target.reportValidity())update(c)}
  $('bmCancel').onclick=closeModal
  $('bmReset').onclick=()=>update({})
 }

 function sourceLinks(m){
  const refs=new Map()
  if(m.source)refs.set(m.source,'Loot source')
  if(m.pace)refs.set(m.pace,'Clear time')
  for(const k of m.refs||[])refs.set(k,'Additional source')
  for(const x of m.itemized?.drops||[])if(x.type==='proxy')refs.set(x.source,x.label)
  return [...refs].map(([k,title])=>link(sources[k],title)).join(' · ')
 }
 function parseBasket(raw,maps,mkt,pins={}){
  if(!Number.isInteger(maps)||maps<1||maps>100000)throw Error('Enter a whole number of maps from 1 to 100,000.')
  const loot=Object.create(null),seen=new Set()
  const lines=raw.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  if(!lines.length||lines.length>100)throw Error('Enter between 1 and 100 lines, one item per line.')
  for(const [i,line] of lines.entries()){
   const match=line.match(/^(\d+(?:\.\d+)?)(?:\s*[x×]\s+|\s+)(.{1,120})$/i)
   if(!match||!(+match[1]>0&&+match[1]<=1e9))throw Error('On line '+(i+1)+', put a positive count before the item name.')
   const name=match[2].trim(),key=slug(name)
   if(!key||seen.has(key))throw Error('Combine repeated counts for '+name+'.')
   if(/tablet/.test(key)||Object.values(SHOP).some(x=>x.name&&slug(x.name)===key))throw Error('For tablets, enter proceeds from verified full-use sales as currency.')
   const p=price(name,mkt.rates,pins)
   if(p.div==null)throw Error('No price for '+name+'. Check the name or enter the sale proceeds as currency.')
   seen.add(key)
   loot[p.name||name]=Number(match[1])
  }
  return {maps,loot}
 }
 function saveOption(key,value){
  prefs()[key]=value
  if(!put(settingsKey,prefs()))toast('Applied in memory. Local storage unavailable.')
  StrategyUI.display(true)
 }
 function lootButton(r,title='Loot breakdown'){
  return `<button class="link dropLink" data-estimate="loot" data-farm="${r.id}" aria-label="Loot breakdown for ${esc(r.name)}">${title}</button>`
 }
 function estimateSwitch(farm=''){
  const enabled=includeOtherRuns()
  return `<button type="button" class="dropSwitch" data-estimate="estimates" data-farm="${farm}" aria-pressed="${enabled}"><span aria-hidden="true"></span>Drops from other runs ${enabled?'on':'off'}</button>`
 }
 const hideoutRewards=['Divine Orb','Fracturing Orb','Headhunter','Mageblood',"Hinekora's Lock",'Mirror of Kalandra']
 function referenceItems(r){
  const names=({rares:['Fracturing Orb','Perfect Exalted Orb','Orb of Annulment'],boxes:['Cryptic Key','Expedition Logbook','Fracturing Orb'],lineage:["Rakiata's Flow",'Divine Orb'],hideouts:hideoutRewards})[r.id]
  if(!names)return ''
  return `<div class="dropReferences"><b>Current prices per item</b>
   <div class="small">${r.id==='hideouts'?'Rewards vary by beacon. Choose a known reward below to price your own chain.':'No verified individual drop counts. These prices are for comparison only and are never added to the reported total.'}</div>
   <div class="chips">${names.map(name=>`<span class="tag">${esc(name)} <b>${amt(price(name,market.rates,data.pins).div)}</b></span>`).join('')}</div></div>`
 }
 function lootDetails(r){
  const config=prefs()[r.id]||{},base=model(r),m=project(base,setup())
  const parts=m.noSample?null:m.itemized
  const rows=(parts?.drops||[]).slice().sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity))
  const supplementary=rows.filter(x=>x.type==='proxy').reduce((acc,x)=>acc+(x.value||0),0)
  const entries=rows.map(x=>{
   const tag=({sample:'Reported',history:'Your runs',proxy:'Proxy',sale:'Sale value',boss:'Hive boss',adjust:'Adjustment'})[x.type]
   const title=x.type==='sale'?x.name+' · Chaos equivalent':x.name
   const units=x.qty==null?'—':div(x.qty,5)
   const priceText=x.price==null?'—':div(x.price,7)
   const rate=x.value==null?'Unpriced':x.excluded?'<s>'+div(x.excluded,4)+'</s> <small>Excluded</small>':div(x.value,4)
   const origin=x.type==='proxy'?x.label:!x.maps?'':div(x.count,3)+' / '+fmt(x.maps,0)+' '+unitOf(r)+(x.maps===1?'':'s')
   const date=x.time?String(x.time).slice(0,10):''
   return `<tr><td><b>${esc(title)}</b>${x.omitted?' <span class="jpTag">Omitted</span>':x.jackpot?' <span class="jpTag">Jackpot</span>':''}<small class="${x.type==='proxy'?'dropHint':''}">${config.basket&&x.type==='sample'?'Your list':tag}${origin?' · '+esc(origin):''}</small></td><td>${units}</td>
    <td>${priceText}<small>${esc(x.provider||'')} ${esc(date)}</small></td><td class="${x.value==null?'gold':x.category==='omen'?'dropHint':''}">${rate}</td></tr>`
  }).join('')
  const cards=parts?`<div class="dropStats">${[['Raw Div/'+unitOf(r),parts.raw],['Omen Div/'+unitOf(r),parts.omens],['Other Div/'+unitOf(r),parts.other],['Gross Div/'+unitOf(r),parts.gross]].map(([k,n])=>`<div><small>${k}</small><b>${div(n,3)}</b></div>`).join('')}</div>`:''
  const sample=config.basket
  const text=sample?Object.entries(sample.loot).map(([name,count])=>count+' '+name).join('\n'):''
  const more=base.usingSample&&examples[r.id]?.supplements
  show('Loot breakdown',`<div class="dropDetails">
   <div class="row"><h3>${esc(r.name)}</h3><b class="${tone(m.hourly)}">${amt(m.hourly,2)}/h net</b></div>
   <div class="small">${esc(m.label)} · ${esc(m.kind)} · ${market.checked?'Market checked '+stamp(market.checked):'Reference prices'}</div>
   ${compareRates(m)}
   <div class="small">${without()?'Without jackpots':'With jackpots'} · ${cutoff()}+ Div per item. Gains are counted after combining tabs within a run. Currency sale totals and adjustments stay in both views.</div>
   ${cards}
   <div class="small dropDesc">${m.noSample?'No matching loot sample for this fog level. Add a list below.':esc(m.note)}</div>
   ${m.use?`<div class="small dropDesc">Grand Mirror share per map · ${amt(m.setupLoot)} additional loot, ${amt(m.setupCost)} costs and ${fmt(m.setupTime,2)} minutes. Total cost ${amt(m.cost)} over ${fmt(m.minutes,2)} min.</div>`:''}
   ${more&&!m.noSample?`<div class="row dropFlag">${estimateSwitch(r.id)}<span class="small">${amt(supplementary,3)}/map from other runs · switch applies to all guides</span></div>`:''}
   ${r.id==='breach'&&base.usingSample?`<button class="dropSwitch" type="button" data-estimate="hive" aria-pressed="${!config.skipBoss}"><span aria-hidden="true"></span>Hive boss drops ${config.skipBoss?'off':'on'}</button>`:''}
   ${parts?.unpriced.length?`<div class="small gold">Unpriced and excluded · ${esc(parts.unpriced.join(', '))}</div>`:''}
   ${entries?`<div class="table"><table><thead><tr><th>Item · count / ${unitOf(r)}s</th><th>Qty/${unitOf(r)}</th><th>Div each</th><th>Div/${unitOf(r)}</th></tr></thead><tbody>${entries}</tbody></table></div>`:`<p>${m.noSample||base.allGross==null?'':amt(base.allGross)+' gross per '+unitOf(r)+' including jackpots. '}${parts?'No net item changes.':'No individual item counts available.'}</p>`}
   <div class="small dropRefs">${sourceLinks(base)}</div>
   ${referenceItems(r)}
   <details class="dropEdit" ${sample?'open':''}><summary>${sample?'Edit your item counts':'Use your own drop counts'}</summary>
    <form id="dropForm">
     <p class="small">Paste a complete sample before expenses. This replaces the default loot and any custom gross for this farm. Use sale proceeds or the original items once. Your stash and History stay unchanged.</p>
     <label>${isGrand(r)?'Islands in sample (include travel drops)':'Maps in sample'}<input required type="number" min="1" max="100000" step="1" id="dropMaps" value="${sample?.maps||(r.id==='hideouts'?5:10)}"></label>
     ${r.id==='hideouts'?`<label>Known chest reward<select id="dropReward"><option value="">Select a reward to fill the list</option>${hideoutRewards.map(item=>`<option value="${esc(item)}">${esc(item)}</option>`).join('')}</select></label>`:''}
     <label>Items · one total per line<textarea id="dropText" required rows="5" maxlength="13500" placeholder="12 Divine Orb&#10;1 Omen of Light&#10;44 Chaos Orb">${esc(text)}</textarea></label>
     <div id="dropPreview" class="small" role="status"></div>
     <div class="btnrow">${sample?'<button id="dropReset" type="button">Use automatic loot</button>':''}<button class="primary" type="submit">Use these drops</button></div>
    </form></details>
    <div class="btnrow"><button type="button" data-estimate="${r.id}">Costs &amp; pace</button><button type="button" id="dropDone">Done</button></div></div>`,true)
  const read=()=>{
   try{
    const next=parseBasket($('dropText').value,$('dropMaps').valueAsNumber,market,data.pins)
    const sample=valueDrops(next,market,data.pins,{})
    $('dropPreview').textContent='Gross per '+unitOf(r)+' at current prices · '+amt(sample.gross,4)+' with jackpots · '+amt(sample.gross-sample.jackpot,4)+' without.'
    return next
   }catch(error){$('dropPreview').textContent=error.message;return null}
  }
  $('dropDone').onclick=closeModal
  if(r.id==='hideouts')$('dropReward').onchange=()=>{
   const value=$('dropReward').value
   if(!value)return
   $('dropText').value='1 '+value
   read()
  }
  $('dropForm').oninput=read
  $('dropForm').onsubmit=e=>{
   e.preventDefault()
   const basket=read()
   if(!basket)return
   const changed={...config,basket,omitted:[]}
   delete changed.gross;delete changed.consistent;delete changed.jackpot
   saveOption(r.id,changed);lootDetails(r)
  }
  if(sample)$('dropReset').onclick=()=>{
   const changed={...config}
   delete changed.basket;delete changed.omitted
   saveOption(r.id,changed);lootDetails(r)
  }
 }

 function action(id,b){
  if(id==='quality'){
   comparableOnly=b.dataset.quality!=='all'
   StrategyUI.display(true)
   $('strategies').querySelector?.('[data-estimate="quality"][aria-pressed="true"]')?.focus({preventScroll:true})
   return
  }
  if(id==='jackpots'){
   saveOption('consistent',b.dataset.mode==='regular')
   $('strategies').querySelector?.('[data-estimate="jackpots"][aria-pressed="true"]')?.focus({preventScroll:true})
   return
  }
  if(id==='loot')return lootDetails(routes.find(r=>r.id===b.dataset.farm))
  if(id==='estimates'){
   saveOption('estimates',!includeOtherRuns())
   if(b.dataset.farm)lootDetails(routes.find(r=>r.id===b.dataset.farm))
   return
  }
  if(id==='hive'){
   const c=prefs().breach||{}
   saveOption('breach',{...c,skipBoss:!c.skipBoss})
   return lootDetails(routes.find(r=>r.id==='breach'))
  }
  if(id==='compare'){
   group='all'
   if(location.hash!==FARM_SECTIONS.rankings.path)location.hash=FARM_SECTIONS.rankings.path
   else StrategyUI.display(true)
   window.scrollTo?.(0,0)
   return
  }
  if(id==='filter'){
   if(Object.hasOwn(groups,b.dataset.group)){group=b.dataset.group;StrategyUI.display(true)}
   return
  }
  if(id==='bank'){
   bankEditor()
   if(b?.dataset.focusSplit)$('bm-jp').focus()
   return
  }
  if(id==='refresh')return refresh()
  const r=routes.find(r=>r.id===id)
  if(r){
   editor(r)
   if(b?.dataset.focusSplit)$('fc-jackpot').focus()
  }
 }
 return {marketRows,cutoff,setCutoff,cutoffPicker,projections,omit,jackpotSwitch,estimateSwitch,action,panel,calculate,bank,project,rank,board,valueDrops,parseBasket,filter:()=>group}
})()
