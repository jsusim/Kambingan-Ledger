import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'

const sources=['prices','ledger','pause','analytics','reports','discord-core','recovery'].map(n=>readFileSync('web/'+n+'.js','utf8'))
const context=vm.createContext({fmt:String,sign:String,esc:String,elapsed:n=>n/60000+' min'})
const {summary,clock,analytics,breakdown,csv,discord,reports,restore}=vm.runInContext([...sources,
 '({summary:s=>summarize(s,s.frozen,{}),clock:SessionPause,analytics:StrategyAnalytics,breakdown:profitBreakdown,csv:csvText,discord:DiscordCore,reports:Reports,restore:Restore.check})'
].join('\n;\n'),context)
const m=60000
const shot=(minute,div,jack=0)=>({id:'shot'+minute,t:minute*m,tab:'Currency',via:'Import',q:{'Divine Orb':div,Rare:jack}})
const run=()=>({id:'run',title:'One',strategy:'abyss',frames:[shot(70,15,1),shot(10,3)],frozen:{rare:{div:30,source:'Test'}},costs:2,maps:2,adjust:0})
const s=run(),original=summary(s)
assert.equal(original.rate,40)
for(const [div,gain] of [[4.99,0],[5,5],[5.01,5.01]]){
 const test=run()
 test.frozen.rare.div=div
 const report=summary(test),split=breakdown(test,report)
 assert.equal(split.jackpotDiv,5)
 assert.equal(split.jackpotGains,gain)
 assert.equal(split.raw,12)
 assert.equal(breakdown(test,report,25).jackpotGains,0)
 assert.match(csv(test,report),/"Jackpot threshold per item in div",5/)
 assert.match(discord.format(test,report),/≥ 5 div each/)
 assert.match(reports.pace(test,report),/at least 5 div each/)
}
assert.equal(original.activeRate,40)
assert.equal(original.activeMs,60*m)
assert.equal(clock.valid(s,true),true)
assert.equal(clock.change({...s,frames:[]},'pause',20*m).length>0,true)
assert.ok(clock.change(s,'pause',69*m),'A future capture blocks a new pause')
const closing=s.frames.shift()
assert.equal(clock.change(s,'pause',20*m),'')
assert.ok(clock.change(s,'pause',21*m))
assert.equal(clock.valid(s,true),false)
const backup={format:'kambingan-ledger-v1',revision:1,pins:{},s,history:[]}
const restored=restore(JSON.parse(JSON.stringify(backup))).s
assert.throws(()=>restore({...backup,s:{...s,pauses:[[4,5],[3,null]]}}),/break/)
assert.throws(()=>restore({...backup,s:{...run(),id:'fresh'},history:[s]}),/break/)
assert.ok(clock.paused(restored))
assert.match(clock.panel(restored,summary(restored)),/Resume timer/)
assert.equal(summary(restored).activeRate,null)
assert.ok(clock.change(restored,'resume',19*m))
assert.equal(clock.change(restored,'resume',50*m),'')
assert.equal(summary(restored).pausedMs,0,'Break lies after the last snapshot')
restored.frames.unshift(closing)
const r=summary(restored),b=breakdown(restored,r)
assert.equal(r.ms,original.ms)
assert.equal(r.profit,original.profit)
assert.equal(r.rate,original.rate)
assert.equal(r.activeMs,30*m)
assert.equal(r.activeRate,80)
assert.equal(b.regularRate,10)
assert.equal(b.activeRegularRate,20)
assert.match(clock.panel(restored,r),/80 net div\/active hour/)
assert.match(reports.pace(restored,r),/20 without jackpot gains/)
assert.match(csv(restored,r),/"Net div\/active hour",80/)
assert.match(csv(restored,r),/"Net div\/active hour excluding jackpot gains",20/)
assert.match(discord.format(restored,r),/80 div\/active hour/)
context.ScanReview={count:()=>2}
const card=discord.card(restored,r)
assert.ok(discord.payload(card))
assert.match(card.title,/40 div\/h/)
assert.match(card.footer.text,/2 unresolved scan warnings/)
assert.match(card.description,/00:30:00 active/)
context.ScanReview={count:()=>0}
assert.doesNotMatch(discord.format(restored,r),/scan warning/)

const future={...restored,pauses:[[0,15*m],[20*m,30*m],[100*m,null]]}
assert.equal(summary(future).pausedMs,15*m)
clock.finish(future)
assert.equal(JSON.stringify(future.pauses),JSON.stringify([[10*m,15*m],[20*m,30*m]]))
assert.ok(clock.valid(future,true))
assert.equal(summary(future).pausedMs,15*m)
const late=run()
assert.equal(clock.change(late,'pause',80*m),'')
clock.finish(late)
assert.equal(late.pauses,undefined)
assert.equal(summary(late).rate,40)
const during={...run(),pauses:[[50*m,null]]}
assert.equal(summary(during).activeRate,null)
clock.finish(during)
assert.equal(during.pauses.at(-1)[1],70*m)
assert.equal(summary(during).activeRate,null)
assert.equal(summary(during).rate,40)
assert.match(clock.panel(during,summary(during)),/scan was taken during a break/)
assert.equal(clock.change(during,'undo'),'')
assert.equal(summary(during).activeRate,40)
const approx=structuredClone(restored)
approx.frames[0].approx=true
assert.equal(summary(approx).activeRate,null)
assert.equal(summary(approx).rate,40)
const intermediate=structuredClone(restored)
intermediate.frames.push(shot(35,7))
assert.equal(summary(intermediate).activeRate,null)
assert.equal(summary(intermediate).rate,40)
const tied={...restored,frames:[shot(12,0),shot(12,8),closing]}
assert.equal(summary(tied).activeRate,null)
assert.equal(summary(tied).rate,null)
const noTime={...restored,pauses:[[0,null]]}
assert.equal(summary(noTime).activeMs,0)
assert.equal(summary(noTime).activeRate,null)
for(const pauses of [null,'',{},[1],[[0]],[[0,1,2]],[[4,3]],[[4,4]],[[0,4],[3,5]],[[1,null],[2,5]],[[1,2.5]],[[-1,2]],[[0,8640000000000001]],Array(5001).fill([0,2])]){
 const bad={...run(),pauses}
 assert.equal(clock.valid(bad),false)
 assert.equal(summary(bad).rate,40)
 assert.equal(summary(bad).activeRate,null)
}
const long=run()
long.frames[0].t=130*m
for(const mode of ['live','saved']){
 const analyze=a=>analytics.analyze(null,[a,long],a.frozen,{},{mode}).list[0]
 const combo=analyze(restored)
 assert.equal(combo.netRate,80/3)
 assert.equal(combo.regularRate,20/3)
 assert.equal(combo.activeRate,80/2.5)
 assert.equal(combo.activeRegularRate,20/2.5)
 assert.equal(combo.activeMs,150*m)
 assert.equal(analyze(intermediate).activeRate,null)
}
console.log('Pause persistence, timing bounds, validation, finish, CSV, weighted analytics and Discord report checks passed.')
