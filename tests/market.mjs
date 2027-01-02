import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const src=name=>fs.readFileSync(new URL('../web/'+name+'.js',import.meta.url),'utf8')
let now=Date.parse('2027-01-01T01:00:00Z'),cache={},requests=[],failed=new Set(),allOffline=false
class Clock extends Date{static now(){return now}}
const sandbox=vm.createContext({
 Date:Clock,AbortSignal,
 get:(key,fallback)=>key==='market'?cache:fallback,
 desktopRequest:async(path,options)=>{
  assert.equal(options.method,'GET')
  assert.match(path,/^\/feed\//)
  const name=path.slice(6)
  requests.push(name)
  if(failed.has(name)||allOffline)throw Error('No connection')
  const source=()=>{
   if(name==='prices'||name==='uniques')return JSON.stringify({items:[{id:'exalted-orb',name:'Exalted Orb',divine:.02}]})
   if(name==='tablets'){
    const card=(uses,n,family='Expedition',mods='Expeditions contain 2 buried Strongboxes')=>
     `<article><h3>${family} Tablet</h3> ${n} Divine ilvl 81 Adds an encounter ${uses} uses remaining ${mods} <a href="/trade2/search/poe2/Conquerors%20of%20Wraeclast/xyz">View on Trade</a></article>`
    const blood='50% increased Quantity of Hiveblood found in Map '
    const gifts='40% increased Quantity of Wombgifts found in Map'
    const rares='Unstable Breaches in Map spawn 2 additional Rare Monsters when Stabilised '
    const triple='Monsters have 12% increased Effectiveness 18% increased Effectiveness of Rare Breach Monsters in Map '+rares
    const pits='Abysses in Map have 18% increased chance to lead to an Abyssal Depths Abyss Pits in Map are twice as likely to have Rewards'
    const mirrors='Delirium Fog in Map spawns 30% increased Fracturing Mirrors'
    const clean='Map has 25% increased number of Rare Monsters Map has 15% increased Monster Rarity'
    return '2027-01-01 01:00 UTC+8 '+card(10,3)+card(9,.1)+card(10,5)+
     card(10,5,'Breach',blood+gifts)+card(10,4,'Breach',rares+gifts)+card(10,1,'Breach',gifts.replace('40%','30%'))+
     card(9,.01,'Breach',blood+gifts)+card(9,.02,'Breach',rares+gifts)+card(10,2,'Breach',rares.replace('spawn 2','spawn 1')+gifts)+
     card(10,3,'Abyss',pits)+card(10,1,'Abyss',pits.replace('18%','17%'))+card(10,8,'Delirium',mirrors)+
     card(10,.1,'Delirium',mirrors.replace('30%','29%'))+card(10,3,'Abyss',clean)+card(9,.01,'Abyss',clean)+
     card(10,8,'Breach',triple)+card(9,1,'Breach',triple)+card(10,2,'Breach',triple.replace('18%','10%'))+
     card(10,2,'Breach',triple.replace('spawn 2','spawn 1'))+card(10,1,'Breach',blood)+
     card(10,1,'Delirium',mirrors).replace('Conquerors%20of%20Wraeclast','Standard')
   }
   if(name==='t15'||name==='t16')return 'Waystone (Tier '+name.slice(1)+') Base price by Item Level Conquerors of Wraeclast · 2027-01-01 i80 17 ex Last 7d High i81 55 ex Last 3d High'
   const label=name==='nj-Currency'?'Exalted Orb':name.slice(3)+' item'
   return JSON.stringify({core:{primary:'divine'},lines:[{id:'token',primaryValue:.01,volumePrimaryValue:8}],items:[{id:'token',name:label}]})
  }
  return new Response('KLM1\t'+new Date(now).toUTCString()+'\tpublic, max-age=600\n'+source())
 }
})
for(const f of ['prices','ledger','market-local'])vm.runInContext(src(f),sandbox)
const read=()=>vm.runInContext('desktopPrices()',sandbox)
const first=read()
assert.equal(first,read())
cache=await first
assert.equal(requests.length,14)
assert.equal(cache.rates['exalted-orb'].div,.01)
assert.equal(cache.rates['waystone-tier-15'].div,.17)
assert.equal(cache.rates['waystone-tier-16'].div,.55)
assert.equal(cache.fullTablets.dig.div,4)
assert.equal(cache.fullTablets.dig.count,2)
const exact={catBlood:5,catRares:4,catGifts:3,catRareBudget:3,catBloodBudget:5,cleanRare:3,pitRewards:3,fracturingMirrors:8,nukeBreachJuiced:8}
for(const [key,div] of Object.entries(exact)){
 const q=cache.fullTablets[key]
 assert.equal(q.div,div,key)
 assert.equal(q.uses,10,key)
 assert.equal(q.count,key==='catGifts'?4:key==='catRareBudget'?2:1,key)
}
// Feed the parsed listings into the desktop forecast, not the hosted API.
for(const f of ['trade-links','waystone-links','routes','special-farms','analytics','community-samples','forecast'])vm.runInContext(src(f),sandbox)
const {G,all}=vm.runInContext('({G:GuideForecast,all:[...ROUTES,...SPECIAL_ROUTES]})',sandbox)
const market=cache
const calc=(id,c={},m=market)=>G.calculate(all.find(r=>r.id===id),m,{},[],c)
const near=(n,x)=>assert(Math.abs(n-x)<1e-8,n+' vs '+x)
near(calc('city-catalysts').tablets,1.7)
near(calc('city-catalysts-budget').tablets,1.4)
near(calc('abyss-cleansed').tablets,.9)
near(calc('abyss-mirrors').tablets,1.4)
near(calc('nuke-breach-juiced').tablets,2.4)
assert.equal(cache.stale,false)
assert.equal(cache.checked,now)
assert.equal(cache.sources.length,9)
assert.equal(cache.warning,'')
now+=8*60000
cache={} // Simulate a desktop app whose cache getter only knows about startup.
cache=await read()
assert.equal(requests.length,14)
now+=3*60000
failed.add('nj-Currency')
cache=await read()
assert.equal(cache.rates['exalted-orb'].div,.02)
assert.equal(cache.source,'POE 2 Economy')
assert.match(cache.warning,/poe.ninja/)
assert.equal(cache.fullTablets.dig.div,4)
now+=3600001
allOffline=true
cache=await read()
assert.equal(cache.stale,true)
assert.equal(cache.rates['exalted-orb'].div,.02)
assert.match(cache.rates['exalted-orb'].source,/Cached/)
assert.match(cache.fullTablets.dig.source,/Cached/)
assert.ok(cache.rates['breach-item'])
cache={}
const restart=vm.createContext({Date:Clock,AbortSignal,get:()=>null,desktopRequest:sandbox.desktopRequest})
for(const f of ['prices','ledger','market-local'])vm.runInContext(src(f),restart)
const offline=await vm.runInContext('desktopPrices()',restart)
assert.equal(offline.checked,null)
assert.equal(offline.stale,true)
assert.equal(offline.source,'Reference')
assert.ok(offline.fullTablets.travel.uses===10)
assert.ok(offline.rates['exalted-orb'].div>0)
for(const key of Object.keys(exact))assert.equal(offline.fullTablets[key],undefined,key)
console.log('Market fixtures OK • 14 feeds, TTL, offline, exact full-use tablet medians, forecast costs, T15/T16, primary and secondary prices')
