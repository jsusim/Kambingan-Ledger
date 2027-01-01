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
    const card=(uses,n)=>`<article><h3>Expedition Tablet</h3> ${n} Divine ilvl 81 Adds an encounter ${uses} uses remaining Expeditions contain 2 buried Strongboxes <a href="/trade2/search/poe2/Conquerors%20of%20Wraeclast/xyz">View on Trade</a></article>`
    return '2027-01-01 01:00 UTC+8 '+card(10,3)+card(9,.1)+card(10,5)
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
console.log('Market fixtures OK • 14 feeds, TTL, offline, full-use tablet medians, T15/T16, primary and secondary prices')
