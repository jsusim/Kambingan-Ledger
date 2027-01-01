import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

execFileSync(process.execPath,[fileURLToPath(new URL('../data/build-guides.mjs',import.meta.url)),'--check'])
const file=JSON.parse(fs.readFileSync(new URL('../data/strategy-guide.json',import.meta.url)))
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
  'analytics','community-samples','forecast','setup-table','guide-sync','market-local'])run(read(name))
 return {ctx,...run('({S:GuideSync,G:GuideForecast,T:SetupTable,all:[...ROUTES,...SPECIAL_ROUTES],market:{rates:{...START_RATES},checked:Date.now()},SHOP,STONE_PRESETS,STONE_BY_GUIDE,STONE_ALTERNATES,slug,desktopPrices})')}
}
const {ctx,S,G,T,all,market,SHOP,STONE_PRESETS,STONE_BY_GUIDE,STONE_ALTERNATES,slug,desktopPrices}=boot()
const route=id=>all.find(r=>r.id===id)
const calc=(id,opts={})=>G.calculate(route(id),market,{},[],opts)
assert.equal(S.status().count,15)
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
for(remote of [null,new Response('',{status:404}),'{',JSON.stringify(next)+' '.repeat(65536)]){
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
console.log('Guide sync passed • offline pack, validation, rollback, matched counts, trade filters, Exiled prices, City rankings and Grand Mirror.')
