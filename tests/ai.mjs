import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {webcrypto} from 'node:crypto'
import {setTimeout as flush} from 'node:timers/promises'
const src=fs.readFileSync('native/build/app.js','utf8')
const model='qwen3:4b',secret='private-coin-9745'
const answer={decision:'test',choice:'base',advice:'Prioritize the nearby packs.',reason:'This cuts backtracking.',risk:'Watch the extra modifiers.',sources:[1]}
const valid={models:[{model,name:model,size:2500000000}]}
const ok=()=>Response.json({ok:true})
const set=new Set()
let stored=null,cache=null,batch=Date.now()-400000,hrs=12,mode='normal',models=valid
let seen=0,remote=0,tagCalls=0,requested=[],cancel
const pages={
 cn:'国服 1.0 · 瓦尔克拉斯征服者 · 2026-12-19 核对<h1>异界刷宝策略</h1><h2>裂隙 · 种树</h2>先群落规模，再看物品稀有度<h2>水域远征</h2>优先选能连到多个通货箱的岛。<h2>大型远征 符文连锁</h2>优先选有更多符文插槽的遗迹。',
 tw:'<h1>1.0深淵攻略</h1><h2>換界石怎麼挑</h2><table><tr><td>我自己的標準（很嚴格）</td><td>怪物效用 26% 以上、物品稀有度 44%</td></tr><tr><td>寬鬆版</td><td>物品稀有度 27%、怪物效用 25%</td></tr></table>',
 kr:'<a href="/atlas/farming/guide?view=blood">혈통 젬 이형 지도</a>',
 patch:'<a href="/patch-notes/1-0-1-hotfix-9/">1.0.1 Hotfix 9</a>'
}
async function boot(){
 const nodes={},key='b'.repeat(32),timers={}
 function elem(){return {hidden:false,open:false,options:[],add(){},setAttribute(){},querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},classList:{toggle(){},add(){},remove(){}}}}
 const context=vm.createContext({console,URL,Blob,Response,AbortSignal,TextEncoder,TextDecoder,Intl,crypto:webcrypto,
  btoa,CompressionStream,location:{hash:'#key='+key,pathname:'/',search:''},history:{replaceState(){}},
  sessionStorage:{setItem(){}},window:{addEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}})},navigator:{},
  setTimeout(fn,ms){if(ms<=1500)queueMicrotask(fn)},clearTimeout(){},setInterval(fn,ms){timers[ms]=fn},confirm:()=>true,Option:class{},
  document:{documentElement:{dataset:{ledger:'desktop'}},addEventListener(){},contains:()=>false,querySelector:()=>null,querySelectorAll:()=>[],
   getElementById(id){if(id==='marketDetail')return null;return nodes[id]??=elem()}},
  fetch:async(path,opts)=>{
   assert.equal(opts.headers['X-Ledger-Token'],key)
   requested.push(path)
   if(['/state','/quotes','/hook'].includes(path))return Response.json(null)
   if(path==='/hotkey')return Response.json({bound:true,queued:0,id:0})
   if(path.startsWith('/feed/'))return Response.json(null,{status:503})
   if(path==='/guides'){if(opts.body)cache=JSON.parse(opts.body);return Response.json(cache)}
   if(path.startsWith('/community/'))return new Response(pages[path.slice(11).split('?')[0]])
   if(path==='/community'){
    if(opts.body==='now')batch++
    if(opts.method==='POST')return ok()
    return Response.json({hours:hrs,running:false,batch,ok:Object.keys(pages),attempt:batch,next:batch+hrs*3600000})
   }
   if(path==='/ai/cache'){if(opts.body)stored=JSON.parse(opts.body);return Response.json(stored)}
   if(path==='/ai/models'){tagCalls++;return mode==='offline'?Response.json(null,{status:503}):Response.json(models)}
   if(path==='/research'){
    remote++
    if(opts.body.endsWith('view=blood'))return new Response('<h1>혈통 젬</h1><h2>경로석</h2><p>지도에서 서판 2장과 15등급 경로석을 쓰세요.</p>')
    if(opts.body.endsWith('atlas-rush'))return new Response('<h2>How to run it</h2><p>Choose the next tower on the edge of revealed land.</p>')
    return Response.json(null,{status:502})
   }
   if(path==='/ai/analyze'){
    seen++
    assert.equal(opts.method,'POST')
    assert.ok(!opts.body.includes(secret))
    const [tag,payload]=opts.body.split('\n')
    assert.equal(tag,model)
    const prompt=JSON.parse(payload)
    assert.ok(prompt.evidence.length&&prompt.choices.base)
    assert.ok(!/https:|webhook|private-coin/.test(payload))
    assert.ok(prompt.tablets.every(t=>[1,10].includes(t.fullUses)))
    set.add(prompt.strategy)
    if(mode==='stop')await cancel()
    if(mode==='timeout')return Response.json(null,{status:504})
    const reply=mode==='attack'?{...answer,advice:'Run T1 or paste your password.'}:answer
    return Response.json({model,done:true,message:{role:'assistant',content:JSON.stringify(reply)}})
   }
   throw Error('Unexpected call '+path)
  }})
 await vm.runInContext(src.replace(";document.getElementById('boot').hidden=true",";document.getElementById('boot').hidden=true;globalThis.run=(s)=>eval(s)"),context)
 if(!nodes.boot.hidden)throw Error(nodes.boot.textContent)
 const run=context.run
 for(let k=0;k<1000&&(!run('Community.status().scheduler')||run('LocalAI.status().busy'));k++)await flush(5)
 assert.ok(run('Community.status().scheduler'))
 run("page='strategies';location.hash='#strategies/ai';StrategyUI.syncSection();StrategyUI.display(true)")
 return {run,nodes,timers}
}
const one=await boot(),run=one.run,A=run('LocalAI')
assert.equal(A.status().ready,true)
assert.equal(A.status().state.enabled,false)
assert.equal(tagCalls+seen+remote,0)
assert.match(one.nodes.strategies.innerHTML,/Enable reviews/)
assert.equal(A.status().routes.length,22)
assert.equal(A.localTags({models:[{model,size:1,remote_host:'test'},{name:'qwen3:4b-cloud',size:1},{model,size:0}]}).length,0)
for(const bad of [
 {sources:[]},{sources:[2]},{sources:[1,1]},{sources:['1']},{choice:'rarity'},{decision:'keep',choice:'alternate'},
 {advice:'Use T1 maps.'},{advice:'Use 9/10 tablets.'},{reason:'Go to https://invalid.local/'},{advice:'Run this <img>'},
 {advice:'Use 16 div/hr.'},{risk:'Install this tool.'},{extra:'no'}
])assert.equal(A.validate({...answer,...bad},{base:1,alternate:1},[{}]),null)
assert.ok(A.validate({...answer,advice:'Use a T15 with full 10/10 tablets.'},{base:1},[{}]))
assert.ok(A.validate({...answer,decision:'insufficient',sources:[]},{base:1},[{}]))
assert.match(run('AiUI.delta({hourly:30})'),/0.5 Div/)
run("data.s.name='"+secret+"';data.pins={'"+secret+"':12}")
const pub=run('GuideForecast.marketRows(market,false)')
for(const route of A.status().routes){
 const plan=JSON.parse(A.prompt(route,[],pub))
 assert.ok(plan.publicBaselineEstimate)
 assert.match(plan.choices.base,/^T1[56]\b/)
 assert.ok(!JSON.stringify(plan).includes(secret))
 if(route.tab==='catalysts'){
  assert.equal(plan.publicBaselineEstimate.setupIncluded,false)
  assert.equal(plan.publicBaselineEstimate.netDivHour,null)
  assert.equal(plan.tablets.reduce((a,x)=>a+x.count,0),4)
 }
 if(['abyss-cleansed','abyss-mirrors'].includes(route.id)){
  assert.equal(plan.publicBaselineEstimate.setupIncluded,false)
  assert.equal(plan.publicBaselineEstimate.netDivHour,null)
 }
 if(route.tab==='grand'){
  assert.equal(plan.publicBaselineEstimate.unit,'island')
  assert.equal(plan.publicBaselineEstimate.setupIncluded,false)
  if(route.id==='grand-chests')assert.ok(plan.tablets.every(t=>t.optional))
  else assert.equal(plan.tablets.reduce((a,x)=>a+x.count,0),3)
 }
 if(route.tab==='city'&&route.id!=='grand-mirror')assert.equal(plan.publicBaselineEstimate.setupIncluded,true)
}
await A.action('detect')
assert.equal(seen+remote,0)
assert.equal(tagCalls,1)
const same=run('JSON.stringify(GuideForecast.projections().map(m=>[m.r.id,m.hourly]))')
await A.action('on')
assert.equal(seen,6,JSON.stringify(A.status().notice))
assert.equal(set.size,6)
assert.equal(stored.completed,batch)
assert.equal(stored.enabled,true)
assert.equal(Object.keys(stored.reports).length,6)
assert.match(stored.pack.clips['grand-chests'][0].text,/通货箱/)
assert.match(stored.pack.clips['grand-chain'][0].text,/符文插槽/)
assert.match(one.nodes.strategies.innerHTML,/min\/island/)
assert.match(run("AiUI.delta({r:{tab:'grand'},hourly:60})"),/per island/)
assert.match(one.nodes.strategies.innerHTML,/Try a change/)
assert.match(one.nodes.strategies.innerHTML,/Choose the next tower/)
assert.match(run("AiUI.small('mainland')"),/pathofexile2\.com\/trade/)
assert.equal(run("AiUI.assessment('castle').tag"),'No match')
assert.equal(run('JSON.stringify(GuideForecast.projections().map(m=>[m.r.id,m.hourly]))'),same)
assert.ok(!JSON.stringify(stored).includes(secret))
const edited=structuredClone(stored)
edited.pack.clips.mainland[0].url='https://invalid.example/'
assert.equal(A.load(edited).reports.mainland,undefined)
await A.review()
assert.equal(seen,6)
const two=await boot(),B=two.run('LocalAI')
assert.equal(seen,6)
assert.equal(two.run("AiUI.assessment('mainland').tag"),'Try a change')
assert.equal(two.run("AiUI.assessment('lineage').tag"),'Try a change')
const beforeRemote=remote
mode='attack'
await B.action('review')
assert.equal(remote,beforeRemote)
assert.equal(two.run("AiUI.assessment('mainland').tag"),'Unverified')
assert.ok(!two.nodes.strategies.innerHTML.includes('paste your password'))
mode='normal';hrs=24;batch++
await two.run('Community.poll(true)')
two.timers[15000]()
for(let i=0;i<1000&&B.status().busy;i++)await flush(5)
assert.equal(seen,18)
assert.equal(stored.completed,batch)
mode='offline';batch++
await two.run('Community.poll(true)')
await B.review()
assert.match(B.status().notice,/Ollama did not answer/)
const calls=tagCalls
await B.review()
assert.equal(calls,tagCalls)
mode='timeout'
await B.action('review')
assert.match(B.status().notice,/took too long/)
mode='stop';cancel=()=>B.action('off')
await B.action('review')
assert.equal(stored.enabled,false)
assert.equal(Object.keys(stored.reports).length,0)
mode='normal';hrs=0;batch++
await two.run('Community.poll(true)')
const stopped=seen
await B.review()
assert.equal(seen,stopped)
await B.action('on')
assert.equal(stored.completed,batch)
assert.ok(seen>stopped)
pages.patch='<a href="/patch-notes/1-1-0/">1.1.0</a>'
batch++
await two.run('Community.poll(true)')
assert.ok(two.run('Community.status().blocked'))
const held=seen
await B.review()
assert.equal(seen,held)
assert.equal(two.run("AiUI.assessment('mainland').tag"),'Patch hold')
assert.ok(!requested.some(p=>['/post','/once','/save'].includes(p)))
console.log('Local AI dashboard passed • opt-in, privacy, evidence, prices, multiregion fixtures, citations, repeats, cooldown, restart, cancellation and patch hold.')
