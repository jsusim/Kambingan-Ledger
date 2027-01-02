'use strict';
// Uses the desktop HTTPS allowlist. Neither sign-in nor a hosted tracker is needed.
const desktopPrices=(()=>{
// POE2WAY publishes indicative base prices by item level, not a price for each roll.
// Check public pages on a per-installation schedule. No account or search data is sent.
const names={ex:'exalted-orb',div:'divine-orb',chaos:'chaos-orb'}
const refs={15:{amount:17,bucket:'i80'},16:{bucket:'i81'}}
const address=tier=>tier==='tablets'?samples:'https://www.poe2way.com/db/item/waystone-tier-'+tier+'/en'
function readBase(html,tier){
 const text=html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
  .replace(/<[^>]+>/g,' ').replace(/&(?:nbsp|#160|#xA0);/gi,' ').replace(/&lt;|&#60;/g,'<')
  .replace(/\s+/g,' ').trim()
 const head=text.match(/Base price by Item Level\s*Conquerors of Wraeclast\s*(?:·|&middot;|&#183;)?\s*(\d{4}-\d\d-\d\d)/i)
 if(!text.includes('Waystone (Tier '+tier+')')||!head||!Number.isFinite(Date.parse(head[1])))return null
 const card=text.slice(head.index+head[0].length).split(/Explore all base|Sources & Uses|Drop level/i)[0].slice(0,650)
 const values=[]
 for(const m of card.matchAll(/i\s*(<\s*75|75\s*[-–]\s*79|80|81|82|83\s*\+)\s*(\d+(?:\.\d+)?)\s*(ex|div|chaos)\b\s*(?:Last\s*(\d+)\s*d\s*)?(High|Medium|Low)?/gi)){
  const amount=Number(m[2]),unit=m[3].toLowerCase()
  if(!(amount>0&&amount<=100000)||!names[unit])continue
  values.push({amount,unit,bucket:'i'+m[1].replace(/\s/g,''),time:head[1],days:m[4]?Number(m[4]):null,thin:m[5]?.toLowerCase()!=='high'})
 }
 return values.find(x=>x.bucket===refs[tier].bucket&&!x.thin)||values.find(x=>!x.thin)||values[0]||null
}
const samples='https://poe2fun.com/crafting/tablets'
// Only count a price, league and use count from the SAME public listing.
// The site's aggregate mixes charge counts, so it must never be used here.
function readTablets(html){
 const clean=html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
 const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/&(?:nbsp|#160|#xA0);/gi,' ').replace(/\s+/g,' ').trim()
 const at=plain(clean).match(/(\d{4}-\d\d-\d\d)\s+(\d\d:\d\d)\s+UTC\+8\b/)
 if(!at)return null
 const time=at[1]+'T'+at[2]+':00+08:00'
 if(!Number.isFinite(Date.parse(time)))return null
 const prices={}
 for(const chunk of clean.split(/<h3\b[^>]*>/i).slice(1)){
  const card=chunk.split(/<\/article\s*>|<h[12]\b/i)[0]
  if(!/\/(?:trade2|trade)\/search\/poe2\/Conquerors of Wraeclast\//i.test(card.replace(/%20|\+/gi,' ')))continue
  const label=plain(card).split('View on Trade')[0]
  const m=label.match(/^(Abyss|Expedition|Breach|Overseer|Irradiated|Delirium) Tablet\s+(\d+(?:\.\d+)?)\s+Divine\b\s+ilvl\s+\d+\b/i)
  if(!m||!(+m[2]>0&&+m[2]<=100000))continue
  const uses=[...label.matchAll(/(\S+)\s+uses?\s+remaining\b/gi)]
  if(uses.length!==1||uses[0][1]!=='10')continue
  const family=m[1].toLowerCase()+'-tablet'
  const record=k=>(prices[k]??=[]).push(+m[2])
  record(family)
  // Match the complete roll combination on a single full-use listing.
  if(family==='breach-tablet'){
   const hasBlood=/\b(?:5\d|60)% increased Quantity of Hiveblood found in Map\b/i.test(label)
   const gifts=Number(label.match(/\b([3-5]\d|60)% increased Quantity of Wombgifts found in Map\b/i)?.[1])
   const rares=Number(label.match(/\bUnstable Breaches in Map spawn ([12]) additional Rare Monsters? when Stabilised\b/i)?.[1])
   if(gifts>=30)record('catGifts')
   if(gifts>=30&&hasBlood)record('catBloodBudget')
   if(gifts>=30&&rares>=1)record('catRareBudget')
   if(gifts>=40&&hasBlood)record('catBlood')
   if(gifts>=40&&rares===2)record('catRares')
  }
  if(family==='abyss-tablet'){
   if(/\b(?:18|19|20)% increased chance to lead to an Abyssal Depths\b/i.test(label)&&/\bAbyss Pits in Map are twice as likely to have Rewards\b/i.test(label))record('pitRewards')
   if(/\b(?:2[5-9]|3[0-5])% increased number of Rare Monsters\b/i.test(label)&&/\b(?:1[5-9]|20)% increased Monster Rarity\b/i.test(label))record('cleanRare')
  }
  if(family==='delirium-tablet'&&/\bDelirium Fog in Map spawns 30% increased Fracturing Mirrors\b/i.test(label))record('fracturingMirrors')
  // Only the guaranteed Exile counts. A chance to contain one is a separate suffix.
  const exiled={irradiated:'irradiatedExile',expedition:'digExile',breach:'breachExile'}[m[1].toLowerCase()]
  if(exiled&&/\b(?:map is|maps are) inhabited by (?:1|an) additional Rogue Exiles?\b/i.test(label)&&
     /increased (?:number of rare monsters|rare monsters|monster rarity|rarity of items found|monster effectiveness)|monsters have \d+% increased effectiveness|map has (?:1|an) additional random modifier/i.test(label))record(exiled)
  if(family==='expedition-tablet'&&/additional Verisium Remnant/i.test(label)&&/Monsters have \d+% increased Effectiveness/i.test(label))record('verisium')
  if(family==='expedition-tablet'&&/Expeditions contain 2 buried Strongboxes/i.test(label)){record('dig');record('digWide')}
  if(family==='breach-tablet'&&/\bMonsters have 1[0-5]% increased Effectiveness\b/i.test(label)&&/\b(?:1[5-9]|20)% increased Effectiveness of Rare Breach Monsters(?: in Map)?\b/i.test(label)&&/\bUnstable Breaches in Map spawn 2 additional Rare Monsters when Stabilised\b/i.test(label))record('nukeBreachJuiced')
  if(family==='abyss-tablet'&&/\b(?:1\d|20)% increased chance to lead to an Abyssal Depths/i.test(label))record('depthsOnly')
  if(family==='abyss-tablet'&&/additional Rare Monsters are spawned from Abysses/i.test(label))record('abyssRares')
  if(family==='irradiated-tablet'&&/increased Quantity of Waystones/i.test(label))record('travel')
  const bonus=/Map has (?:1|an) additional random modifier/i.test(label)
  if(bonus)record(family+'-random')
  if(family==='irradiated-tablet'){
   // Use the same minimums as the island shopping filters. Keep cheap and
   // +1 sets apart so travel estimates do not pay a premium by accident.
   if(/\bMonsters have 1[0-5]% increased Effectiveness\b/i.test(label))record(bonus?'grandEffect':'grandTravel')
   if(/\b(?:[89]|1[0-2])% increased Rarity of Items found in Map\b/i.test(label))record(bonus?'grandItem':'grandCheap')
   if(bonus&&/\bMap has (?:2[5-9]|3[0-5])% increased number of Rare Monsters\b/i.test(label))record('grandRare')
  }
 }
 const entries=Object.entries(prices).map(([k,vals])=>{
  vals.sort((a,b)=>a-b)
  const n=vals.length,div=(vals[Math.floor(n/2)]+vals[Math.floor((n-1)/2)])/2
  return [k,{uses:10,div,count:n,time,source:'POE2FUN · '+n+(n===1?' listing':' listings'),sourceUrl:samples,thin:n<5}]
 })
 return entries.length?{quotes:Object.fromEntries(entries)}:null
}
// Full 10/10 rare asks, Conquerors, 31 Dec 2026. Individual floors are
// alternatives, never summed to manufacture a price for a multi-mod roll.
const fullFloors={
 verisium:[4,'div','Verisium + effectiveness'],
 runic:[4,'div','Runic modifier + effectiveness'],
 'delirium-tablet':[1,'div','Scouting tablet'],
 dig:[1,'ex','1–2 buried boxes'],
 digWide:[1,'ex','1–2 buried boxes'],
 'abyss-tablet':[2,'chaos','2–3 extra Abyss rares'],
 'abyss-tablet-random':[48,'chaos','Additional random modifier'],
 'expedition-tablet-random':[74,'ex','Additional random modifier'],
 'irradiated-tablet-random':[22,'chaos','Additional random modifier'],
 'breach-tablet-random':[10,'ex','Additional random modifier'],
 'breach-tablet':[15,'ex','Extra rare on stabilisation'],
 'overseer-tablet':[10,'ex','13–20% boss quantity'],
 treasure:[10,'ex','35–60% boss item rarity'],
 travel:[1,'div','Waystone quantity']
}
function fullPrices(rates,observations){
 const result={}
 for(const [key,[amount,unit,roll]] of Object.entries(fullFloors)){
  const fx=unit==='div'?1:rates[names[unit]]?.div
  if(!(fx>0))continue
  const travel=key==='travel'||key==='delirium-tablet'
  result[key]={uses:10,amount,unit,div:amount*fx,thin:true,roll,time:'2026-12-31',
   source:'Reference · '+(travel?'POE2FUN':'ExileScope'),sourceUrl:travel?samples:'https://exilescope.com/tablets/?lang=en'}
  if(travel)result[key].time='2027-01-01'
  if(key==='runic')Object.assign(result[key],{time:'2026-12-29',source:'Reference · InsaneBuild',sourceUrl:'https://insanebuild.gg/blog/path-of-exile-2/poe-2-farming-strategies/poe-2-nuke-zone-farming-monster-effectiveness'})
 }
 for(const [key,q] of Object.entries(observations?.quotes||{})){
  if(q.uses!==10||!(q.div>0)||Date.parse(q.time)<Date.parse(result[key]?.time||'2026-12-31')-86400000)continue
  result[key]={...q,source:q.source.replace(/ · Cached$/, '')+((observations.failed||q.cached)?' · Cached':'')}
 }
 return result
}
const types=['Currency','Fragments','Breach','Abyss','Ritual','Forgemarks','Expedition','Verisium','Delirium']
const ninja=types.map(n=>'nj-'+n)
const order=[ninja[0],'prices',...ninja.slice(1),'uniques','t15','t16','tablets']
const plain=['prices','uniques',...ninja]
const hour=3600000
const period=key=>key==='tablets'?hour:key==='t15'||key==='t16'?3*hour:301000
const asDate=(value,now)=>{
 const t=typeof value==='string'&&value.length<100?Date.parse(value):NaN
 return Number.isFinite(t)&&t>0&&t<=now+300000?new Date(t).toISOString():null
}
async function download(key,now,deadline){
 const remaining=deadline-Date.now()
 if(remaining<350)throw Error('Price check took too long.')
 const signal=AbortSignal.timeout(Math.min(remaining,11500))
 const res=await desktopRequest('/feed/'+key,{method:'GET',cache:'no-store',signal})
 if(!res.ok)throw Error('Source unavailable.')
 let raw=await res.text(),modified=null,ttl=0
 if(raw.length>8*1024*1024+600)throw Error('Feed too large.')
 if(raw.startsWith('KLM1\t')){
  const end=raw.indexOf('\n')
  if(end<0||end>550)throw Error('Invalid quote headers.')
  const [,when,control]=raw.slice(0,end).split('\t')
  modified=asDate(when,now)
  ttl=Number((control||'').match(/(?:^|[,\s])max-age=(\d+)/i)?.[1]||0)*1000
  raw=raw.slice(end+1)
 }
 raw=raw.replace(/^\uFEFF/,'')
 let parsed,updatedAt=modified
 if(key==='tablets')parsed=readTablets(raw)
 else if(key==='t15'||key==='t16')parsed=readBase(raw,Number(key.slice(1)))
 else{
  const json=JSON.parse(raw)
  updatedAt=asDate(json.updatedAt,now)||modified||new Date(now).toISOString()
  parsed=key.startsWith('nj-')?ninjaRates(json,updatedAt):ratesFrom(json,'POE 2 Economy')
  if((key==='nj-Currency'||key==='prices')&&!(parsed['exalted-orb']?.div>0))throw Error('Unexpected quote format.')
 }
 if(!parsed)throw Error('No matching quote.')
 return {parsed,meta:{checked:now,updatedAt,next:now+Math.max(period(key),Math.min(ttl,24*hour)),failed:false}}
}
async function prices(){
 const previous=memo||get('market',{})||{},old=previous.desktopFeedMeta||{},meta={},observed={}
 const now=Date.now(),deadline=now+14500
 // Keep the UI, hotkey and local saves responsive even while a feed is slow.
 let cursor=0
 async function worker(){
  while(cursor<order.length){
   const key=order[cursor++],last=old[key]||{}
   if(last.next>now&&last.next<=now+24*hour&&last.checked<=now){
    meta[key]=last
    continue
   }
   try{
    const result=await download(key,now,deadline)
    meta[key]=result.meta
    observed[key]=result.parsed
   }catch{
    meta[key]={checked:last.checked||0,updatedAt:last.updatedAt||null,
     next:now+(plain.includes(key)?60000:300000),failed:true}
   }
  }
 }
 await Promise.all([worker(),worker(),worker()])
 // Keep one merged set on disk. Each rate carries the source key it came
 // from so unrelated outages do not clear or re-date a previous balance.
 const buckets={}
 for(const key of plain)buckets[key]=observed[key]||Object.create(null)
 for(const [k,v] of Object.entries(previous.rates||{})){
  const key=v?.desktopFeed
  if(plain.includes(key)&&!observed[key]&&v.div>0&&Number.isFinite(v.div)&&typeof v.source==='string')
   buckets[key][k]=v
 }
 const rates={...START_RATES}
 for(const failed of [true,false])for(const key of ['uniques','prices',...ninja.slice().reverse()]){
  if(meta[key].failed!==failed)continue
  for(const [k,v] of Object.entries(buckets[key])){
   if(k==='__proto__'||k==='constructor'||k==='prototype')continue
   rates[k]={...v,time:asDate(v.time,now)||meta[key].updatedAt,desktopFeed:key,
    source:v.source.replace(/ · Cached$/,'')+(failed?' · Cached':'')}
  }
 }
 const notes=[]
 const primary=!meta[ninja[0]].failed?ninja[0]:!meta.prices.failed?'prices':
  (meta[ninja[0]].checked||0)>=(meta.prices.checked||0)?ninja[0]:'prices'
 const {checked,updatedAt,failed}=meta[primary]
 const source=!checked?'Reference':primary==='prices'?'POE 2 Economy':'poe.ninja'
 if(meta[ninja[0]].failed)notes.push('poe.ninja currency unavailable. '+
    (meta.prices.failed?checked?'Using cached quotes.':'Using Dec 31, 2026 reference prices.':'Using POE 2 Economy for currency.'))
 if(ninja.slice(1).some(key=>meta[key].failed))notes.push('Some categories use saved or reference prices.')
 if(meta.prices.failed&&meta.uniques.failed&&!meta[ninja[0]].failed)notes.push('Supplementary feeds unavailable.')
 const outdated=!!checked&&(now-Date.parse(updatedAt)>3*hour||now-checked>3*hour)
 if(outdated)notes.push('Some prices are over three hours old.')
 const sources=types.map((name,i)=>({name,checked:meta[ninja[i]].checked||null,available:!meta[ninja[i]].failed}))
 const bases={...previous.desktopBases}
 for(const tier of [15,16]){
  const feed='t'+tier,key='waystone-tier-'+tier
  if(observed[feed])bases[feed]=observed[feed]
  if(rates[key]?.div>0&&!/Cached|Reference/.test(rates[key].source))continue
  const quote=bases[feed]||(tier===15?{...refs[tier],unit:'ex',thin:true,time:'2026-12-31'}:null)
  if(!quote)continue
  const fx=quote.unit==='div'?{div:1,source:'Base'}:rates[names[quote.unit]]
  if(!fx?.div)continue
  const cached=meta[feed].failed||/Cached|Reference/.test(fx.source)
  rates[key]={name:'Waystone (Tier '+tier+')',div:quote.amount*fx.div,thin:quote.thin,time:quote.time,
    source:(bases[feed]?'':'Reference · ')+'POE2WAY base'+(cached?' · Cached':''),
    unit:quote.unit,amount:quote.amount,baseBucket:quote.bucket,sourceChecked:meta[feed].checked||null,
    days:quote.days,sourceUrl:address(tier)}
 }
 const quotes={}
 for(const [key,q] of Object.entries(previous.fullTablets||{})){
  if(q.uses===10&&q.source?.startsWith('POE2FUN · ')&&q.div>0)
   quotes[key]={...q,cached:!!observed.tablets||!!q.cached}
 }
 Object.assign(quotes,observed.tablets?.quotes)
 const fullTablets=fullPrices(rates,{quotes,failed:meta.tablets.failed})
 return {rates,source,sources,checked:checked||null,updatedAt:updatedAt||null,stale:!!(failed||outdated||!checked),
  uniqueTime:meta.uniques.updatedAt||null,warning:notes.join(' '),fullTablets,
  tabletChecked:meta.tablets.failed?null:meta.tablets.checked,desktopBases:bases,desktopFeedMeta:meta}
}
// Reuse the most recent in-memory rates if a later in-session refresh
// fails. The SQLite cache read at startup can be older than these rates.
let running=null,memo=null
return ()=>running??=prices().then(next=>(memo=next)).finally(()=>{running=null})
})();
