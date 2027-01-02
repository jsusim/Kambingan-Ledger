import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

execFileSync(process.execPath,[fileURLToPath(new URL('../data/build-guides.mjs',import.meta.url)),'--check'])
const readGuide=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name,import.meta.url)))
const file=readGuide('strategy-guide-v1.4.json')
const legacy=readGuide('strategy-guide.json')
assert.equal(Object.keys(legacy.routes).length,15)
assert.ok(Object.keys(legacy.routes).every(id=>Object.hasOwn(file.routes,id)))
const read=name=>fs.readFileSync(new URL('../web/'+name+'.js',import.meta.url),'utf8')
const store={'data':{history:[{title:'Untouched'}]},'strategy-prefs':{pace:'fast'}}
const old=JSON.stringify(store)
let remote=file,calls=0,blocked=false,direct=null,at=0,writes=0,paint=0,fail=false
function boot(){
 const ctx=vm.createContext({
  get:(key,fallback)=>store[key]??fallback,put:(key,val)=>{
   assert.equal(key,'guide-pack-v1')
   if(fail)return false
   store[key]=structuredClone(val);writes++;return true
  },
  TextEncoder,Response,AbortSignal,page:'strategies',StrategyUI:{invalidate(){},display(){paint++}},
  desktopRequest:async path=>{
   assert.equal(path,'/updates/guides')
   calls++
   if(remote===null)throw Error('Offline')
   if(remote instanceof Response)return remote
   return new Response(typeof remote==='string'?remote:JSON.stringify(remote))
  },
  Community:{status:()=>({blocked,cache:{sets:{abyss:{at}}}}),sample:k=>k==='abyss'?direct:null,
   revise:(r,notes)=>({r,notes}),preset:()=>null},
  esc:String,fmt:String,stamp:String,tone:()=>'',fetching:false,data:{pins:{},history:[]}
 })
 const run=js=>vm.runInContext(js,ctx)
 for(const name of ['prices','ledger','trade-links','waystone-links','routes','special-farms','route-notes',
  'analytics','community-samples','forecast','encounters','setup-table','guide-sync','market-local'])run(read(name))
 return {ctx,...run('({S:GuideSync,G:GuideForecast,T:SetupTable,all:[...ROUTES,...SPECIAL_ROUTES],market:{rates:{...START_RATES},checked:Date.now()},SHOP,STONE_PRESETS,STONE_BY_GUIDE,STONE_ALTERNATES,slug,desktopPrices})')}
}
const {ctx,S,G,T,all,market,SHOP,STONE_PRESETS,STONE_BY_GUIDE,STONE_ALTERNATES,slug,desktopPrices}=boot()
const route=id=>all.find(r=>r.id===id)
const calc=(id,opts={})=>G.calculate(route(id),market,{},[],opts)
assert.equal(S.status().count,22)
assert.equal(G.cutoff(),5)
assert.match(G.cutoffPicker(),/value="5" selected>5\+ Div/)
for(const threshold of [5,10,15,25,50,0,null]){
 store['guide-forecast-v1']={threshold}
 assert.equal(boot().G.cutoff(),threshold||5)
}
delete store['guide-forecast-v1']
const unsplit={gross:12,jackpot:6}
assert.equal(calc('abyss',unsplit).regularGross,null)
assert.equal(calc('abyss',{...unsplit,threshold:25}).regularGross,6)
assert.equal(calc('abyss',{...unsplit,splitAt:5}).regularGross,6)
assert.equal(calc('abyss',{...unsplit,splitAt:25}).regularGross,null)
const scouting={push:0,loot:12,lootJackpot:6}
assert.equal(G.bank(market,calc('grand-mirror'),scouting).regularIncome,null)
assert.equal(G.bank(market,calc('grand-mirror',{threshold:25}),scouting).regularIncome,6)
assert.equal(G.bank(market,calc('grand-mirror'),{...scouting,splitAt:5}).regularIncome,6)
const thresholdBasket={maps:1,loot:{'Divine Orb':5,'Extra':1,'Common':3}}
const thresholdMarket={...market,rates:{...market.rates,extra:{div:5,source:'Test'},common:{div:4.99,source:'Test'}}}
const testRate=opts=>G.calculate(route('abyss'),thresholdMarket,{},[],{basket:thresholdBasket,...opts})
assert.equal(testRate({}).itemized.jackpot,5)
assert.equal(testRate({consistent:true}).gross,5+3*4.99)
assert.equal(testRate({threshold:10}).itemized.jackpot,0)
assert.ok(file.revision>=42)
assert.equal(new Set(all.map(r=>r.id)).size,22)
assert.equal(new Set(T.matches('All','').map(x=>x.id)).size,45)
assert.equal(T.matches('City Breach','').length,2)
assert.ok(T.matches('Standard','Cleansed Fracturing').some(x=>x.id==='abyss-cleansed'))
assert.match(T.briefing(route('abyss')),/data-plan="abyss-mirrors"/)
assert.match(T.briefing(route('breach')),/data-plan="city-catalysts-budget"/)
assert.equal(S.status().source,'Bundled')
assert.equal(S.status().revision,file.revision)
assert.equal(calls,0)
assert.equal((await S.refresh()).changed,false)
assert.equal(writes,0)
assert.equal(S.validate(file),true)
const before=calc('abyss'),fixed=calc('abyss',{fixedSample:true})
const next=structuredClone(file)
next.revision++
next.routes['city-mixed'].prep='Review the three guaranteed Exiles before opening the City.'
next.samples.abyss.loot['Divine Orb']+=1
for(const edit of [
 p=>p.schema++,p=>p.league='Standard',p=>p.patch='1.1',p=>p.date='2027-02-30',
 p=>p.date='2050-04-01',p=>p.date='2026-12-31',p=>p.revision='39',p=>p.revision-=2,
 p=>p.routes.abyss.prep='<img src=x>',p=>p.routes.mainland.prep='Use T1 maps.',p=>p.routes.abyss.targets='Roll tier 1 waystones.',p=>p.routes.breach.priority='https://example.invalid',
 p=>p.routes.abyss.goal='X'.repeat(513),p=>p.routes.castle.goal='hidden\u202equality',
 p=>delete p.routes['city-catalysts-budget'],p=>delete p.routes['abyss-mirrors'],
 p=>delete p.routes.breach,p=>p.routes.abyss.url='external',p=>p.routes.extra={},
 p=>p.samples.abyss.loot['Divine Orb']=999999,p=>p.samples.abyss.gross=20,
 p=>delete p.samples.hive.bosses,p=>p.samples.city.loot.unknown=1,p=>p.samples.city.maps=5,
 p=>p.execute='action',p=>Object.defineProperty(p,'__proto__',{value:{},enumerable:true})
]){
 remote=structuredClone(next);edit(remote)
 const out=await S.refresh()
 assert.equal(out.ok,false,String(edit))
 assert.equal(out.revision,file.revision)
}
for(remote of [legacy,null,new Response('',{status:404}),'{',JSON.stringify(next)+' '.repeat(65536)]){
 const out=await S.refresh()
 assert.equal(out.ok,false)
 assert.equal(out.revision,file.revision)
}
assert.equal(writes,0)
assert.equal(JSON.stringify(store),old)
remote=next
fail=true
assert.equal((await S.refresh()).ok,false)
assert.equal(S.status().revision,file.revision)
fail=false
blocked=true
const baseline=calls
assert.equal((await S.refresh()).ok,false)
assert.equal(calls,baseline)
blocked=false
const first=S.refresh()
assert.equal(first,S.refresh())
const success=await first
assert.equal(success.changed,true)
assert.equal(success.revision,next.revision)
assert.equal(paint,1)
assert.equal(writes,1)
assert.equal(calls,baseline+1)
assert.ok(T.briefing(route('city-mixed')).includes(next.routes['city-mixed'].prep))
assert.equal(boot().S.notes('city-mixed').prep,next.routes['city-mixed'].prep)
assert.equal(S.status().source,'Saved')
assert.ok(Math.abs(calc('abyss').itemized.raw-before.itemized.raw-1/next.samples.abyss.maps)<1e-8)
assert.match(calc('abyss').note,/reviewed counts/)
assert.equal(calc('abyss',{fixedSample:true}).gross,fixed.gross)
assert.equal(calc('abyss',{gross:999}).gross,999)
assert.equal(calc('abyss',{basket:{maps:2,loot:{'Divine Orb':5}}}).gross,2.5)
const history=[{strategy:'abyss',maps:2,costs:0,adjust:0,frames:[{tab:'Currency',t:1000,q:{'Divine Orb':1}},{tab:'Currency',t:601000,q:{'Divine Orb':23}}]}]
assert.equal(G.calculate(route('abyss'),market,{},history,{}).gross,11)
direct=structuredClone(file.samples.abyss)
at=Date.parse(file.date+'T00:00:00+08:00')
assert.equal(calc('abyss').gross,before.gross)
direct=null
blocked=true
assert.equal(S.status().source,'Bundled')
assert.equal(calc('abyss').gross,before.gross)
blocked=false
remote=file
assert.equal((await S.refresh()).ok,false)
assert.equal(S.status().revision,next.revision)
remote=null
assert.equal((await S.refresh()).revision,next.revision)
store['guide-pack-v1'].routes.mainland.targets='<script>'
assert.equal(boot().S.status().source,'Bundled')
delete store['guide-pack-v1']
assert.equal(JSON.stringify(store),old)

// Check the actual official trade payloads and the filters behind each route.
const decode=url=>{
 assert.ok(url.startsWith('https://pathofexile2.com/trade/search/poe2/Conquerors%20of%20Wraeclast/'))
 return JSON.parse(gunzipSync(Buffer.from(url.split('/').at(-1),'base64url')))
}
for(const [name,offer] of Object.entries(SHOP)){
 if(!offer.type.endsWith('Tablet'))continue
 const uses=['Clear Skies','Wraeclast Besieged'].includes(offer.name)?5:offer.name?1:10
 for(const url of [offer.target,offer.base]){
  const rows=decode(url).stats.flatMap(g=>g.filters).filter(x=>x.id==='pseudo.pseudo_number_of_uses_remaining')
  assert.equal(rows.length,1,name)
  assert.equal(rows[0].disabled,false,name)
  assert.deepEqual(rows[0].value,{min:uses,max:uses},name)
 }
}
const way=id=>decode(STONE_PRESETS[STONE_BY_GUIDE[id]].target)
assert.deepEqual(way('city-catalysts').stats[0].filters[0].value,{min:7,max:8})
assert.equal(way('abyss-cleansed').filters.map_filters.filters.map_rare_monsters.min,30)
assert.equal(way('abyss-mirrors').filters.map_filters.filters.map_iir.min,38)
assert.equal(way('nuke-breach-juiced').filters.map_filters.filters.map_iir.min,25)
const rolls=k=>decode(SHOP[k].target).stats[0].filters.map(x=>[x.id,x.value?.min])
assert.deepEqual(rolls('catBlood'),[['explicit.stat_2778285247',50],['explicit.stat_472809816',40]])
assert.deepEqual(rolls('catRares'),[['explicit.stat_3762913035',2],['explicit.stat_472809816',40]])
assert.deepEqual(rolls('pitRewards'),[['explicit.stat_2722831300',18],['explicit.stat_4256531808',undefined]])
assert.deepEqual(rolls('fracturingMirrors'),[['explicit.stat_551040294',30]])
for(const id of ['digExile','breachExile','irradiatedExile']){
 const item=SHOP[id]
 for(const link of ['target','exileOnly']){
  const q=decode(item[link]),rows=q.stats.flatMap(x=>x.filters)
  assert.equal(q.type,item.type)
  assert.deepEqual(rows.find(row=>row.id==='pseudo.pseudo_number_of_uses_remaining').value,{min:10,max:10})
  assert.equal(rows.find(row=>row.id==='explicit.stat_3550168289').value.min,1)
  const extra=q.stats.find(x=>x.type==='count')
  if(link==='target'){assert.equal(extra.value.min,1);assert.equal(extra.filters.length,5)}
  else assert.equal(extra,undefined)
 }
}
for(const key of Object.values(STONE_BY_GUIDE).concat(Object.values(STONE_ALTERNATES))){
 const tier=decode(STONE_PRESETS[key].target).filters.map_filters.filters.map_tier
 assert.ok(tier.min>=15&&tier.max<=16)
}
const stone=decode(STONE_PRESETS[STONE_BY_GUIDE['city-mixed']].target)
assert.equal(stone.filters.map_filters.filters.map_rare_monsters.min,30)
assert.equal(stone.filters.misc_filters.filters.corrupted.option,'true')
assert.deepEqual(stone.stats[0].filters[0].value,{min:8,max:8})
assert.equal(route('city-mixed').master,'Hilda')
assert.equal(route('grand-mirror').watch.includes('Cryptic Key'),false)
assert.match(route('city-expedition').tip+' '+route('city-expedition').atlas.join(' '),/Matriarch/)
const card=(family,n,uses,line,league='Conquerors%20of%20Wraeclast')=>
 '<article><h3>'+family+' Tablet</h3> '+n+' Divine ilvl 81 '+uses+' uses remaining '+line+' <a href="/trade2/search/poe2/'+league+'/x">View on Trade</a></article>'
const exile='Map is inhabited by 1 additional Rogue Exile '
const cards=['Expedition','Breach','Irradiated'].map(family=>
 card(family,3,10,exile+'Map has 1 additional random modifier')+
 card(family,5,10,exile+'Monsters have 42% increased Effectiveness')+
 card(family,100,9,exile+'Map has 1 additional random modifier')+
 card(family,100,10,exile+'Map has 1 additional random modifier','Standard')+
 card(family,200,10,'10% chance to contain 1 additional Rogue Exile Map has 1 additional random modifier')+
 card(family,200,10,'15% chance to be inhabited by 1 additional Rogue Exile Map has 1 additional random modifier')+
 card(family,200,10,exile+'increased Quantity of Waystones')).join('')
ctx.desktopRequest=async path=>{
 if(path!=='/feed/tablets')throw Error('Synthetic sample')
 return new Response('KLM1\t'+new Date().toUTCString()+'\tpublic, max-age=600\n2027-01-01 10:10 UTC+8 '+cards)
}
market.fullTablets=(await desktopPrices()).fullTablets
for(const id of ['digExile','breachExile','irradiatedExile']){
 const q=market.fullTablets[id]
 assert.equal(q.uses,10)
 assert.equal(q.div,4)
 assert.equal(q.count,2)
}
for(const name of ['Waystone (Tier 15)','Unforeseen Consequences','Orb of Alchemy','Vaal Orb','Exalted Orb',...calc('city-mixed').itemized.unpriced])
 market.rates[slug(name)]={div:.1,source:'Test'}
const hilda=calc('city-mixed')
assert.equal(hilda.scenario,true)
assert.equal(hilda.recipeRows.some(r=>r.name==='Vaal Orb'),true)
assert.ok(Math.abs(hilda.tablets-1.3)<1e-8) // 1 × .1 single-use, plus three 4 Div 10/10 tablets
assert.equal(hilda.itemized.raw,2)
const prep=calc('grand-mirror')
const bank=G.bank(market,prep)
const total=G.project(hilda,bank)
assert.equal(total.cost,hilda.cost+bank.cost/bank.payouts)
assert.equal(total.minutes,hilda.minutes+bank.minutes/bank.payouts)
assert.ok(Number.isFinite(total.withHourly)&&Number.isFinite(total.withoutHourly))
ctx.market=market
assert.match(G.board(),/Untimed City loot estimate/)

// A cheap family quote cannot stand in for a full set of specialty rolls.
// Use separate, deterministic quotes for the two Catalyst shopping lists.
const near=(value,target)=>assert.ok(Number.isFinite(value)&&Math.abs(value-target)<1e-8,value+' vs '+target)
const fresh=div=>({uses:10,div,source:'Synthetic',time:new Date().toISOString()})
const variants=['city-catalysts','city-catalysts-budget','abyss-cleansed','abyss-mirrors','nuke-breach-juiced']
const generic={'breach-tablet':fresh(.01),'abyss-tablet':fresh(.01),'delirium-tablet':fresh(.01)}
const prices={catBlood:5,catRares:4,catBloodBudget:4,catGifts:2,catRareBudget:3,cleanRare:3,pitRewards:3,fracturingMirrors:8,nukeBreachJuiced:7}
Object.assign(market.fullTablets,generic,Object.fromEntries(Object.entries(prices).map(([k,v])=>[k,fresh(v)])))
for(const id of variants){
 const r=route(id)
 for(const [,key] of r.slots){
  const short={...market.fullTablets,[key]:{uses:9,div:.01}}
  for(const fullTablets of [short,generic]){
   const m=G.calculate(r,{...market,fullTablets},{},[],{gross:4,minutes:6,extra:0})
   assert.equal(m.cost,null,key)
   assert.equal(m.hourly,null,key)
  }
 }
 const a=calc(id,{minutes:5,extra:.1,gross:5,fog:true})
 const projected=G.project(a,bank)
 assert.equal(projected.use,id==='nuke-breach-juiced')
 near(projected.setupTime,projected.use?bank.minutes/bank.payouts:0)
 near(projected.setupCost,projected.use?bank.cost/bank.payouts:0)
 near(projected.hourly,(projected.gross-projected.cost)*60/projected.minutes)
}
const full=calc('city-catalysts')
assert.equal(full.itemized.maps,20)
assert.equal(full.itemized.drops.length,44)
assert.ok(!full.itemized.drops.some(x=>/Wombgift|Hiveblood/.test(x.name)))
near(full.itemized.raw,15/20)
near(full.tablets,1.7)
near(calc('city-catalysts-budget').tablets,1.1)
assert.equal(full.minutes,null)
assert.equal(full.partial,true)
assert.equal(full.cost,null)
assert.equal(calc('city-catalysts',{minutes:6}).hourly,null)
assert.equal(calc('city-catalysts',{extra:.1}).hourly,null)
assert.equal(calc('city-catalysts-budget',{extra:.1,minutes:6}).gross,null)
assert.equal(calc('abyss-cleansed').gross,null)
assert.equal(calc('abyss-cleansed').minutes,null)
near(calc('abyss-cleansed').tablets,.9)
near(calc('abyss-mirrors').minutes,64/14)
near(calc('abyss-mirrors').tablets,1.4)
assert.equal(calc('abyss-mirrors').gross,null)
near(calc('nuke-breach-juiced').tablets,2.1)
assert.equal(calc('nuke-breach-juiced').partial,true)
for(const id of ['city-catalysts','abyss','city-expedition']){
 for(const name of calc(id).itemized.unpriced)market.rates[slug(name)]={div:.01,source:'Fixture'}
}
market.rates['omen-of-light']={div:30,source:'Fixture'}
const lit=calc('abyss',{threshold:25})
near(lit.withHourly-lit.withoutHourly,30*file.samples.abyss.loot['Omen of Light']/file.samples.abyss.maps*60/lit.minutes)
market.rates['omen-of-light'].div=20
const panel=id=>G.panel(route(id))
assert.match(panel('city-catalysts'),/Gross \/ City/)
assert.match(panel('city-catalysts'),/164 gifts and 91,000 Hiveblood/)
assert.doesNotMatch(panel('city-catalysts-budget'),/Gross \/ City/)
assert.match(panel('abyss'),/five per 100 gives/)
assert.match(panel('city-expedition'),/20 scouting maps/)
assert.equal(G.projections().length,21)
assert.equal(JSON.stringify(store),old)
console.log('Guide sync passed • 22 guides, 45 setups, legacy isolation, matched counts, full-use pricing, City Breach, Abyss and Grand Mirror.')
