import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
const read=file=>fs.readFileSync('web/'+file+'.js','utf8')
const nodes={},calls=[],alerts=[],store={}
const $=id=>nodes[id]??={open:false,hidden:true,innerHTML:'',value:''}
let now=2000000000000,offline=false,guideChecks=0
const fixture=tag=>({tag_name:tag,prerelease:tag.includes('beta'),html_url:'https://example.invalid/',
 assets:[{name:'Kambingan-Ledger-Desktop-'+tag+'-Windows-x64.zip',state:'uploaded',size:420000}]})
let releases=[fixture('v1.2-beta'),fixture('v1.6-beta'),fixture('v1.4'),fixture('v1.5')]
const ctx=vm.createContext({
 $,Date:{now:()=>now},setTimeout(){},setInterval(){},get:(k,d)=>store[k]??d,put:(k,v)=>store[k]=structuredClone(v),
 esc:String,stamp:String,GuideSync:{status:()=>({revision:42,count:22,source:'Bundled',date:'2027-01-02'}),refresh:async()=>{guideChecks++;return {ok:true,message:'Current'}}},
 show:(title,html)=>{$('content').innerHTML=html;$('modal').open=true},
 desktopPost:async (...args)=>{alerts.push(args);return Response.json({ok:true})},
 desktopRequest:async (...args)=>{calls.push(args);if(offline)throw Error('offline');return Response.json(releases)},
 Companion:{badge:()=> 'F8 ready'},window:{screen:{width:1920,height:1080}},navigator:{clipboard:{writeText:async t=>{$('clipboard').value=t}}},
 market:{rates:{},checked:1},data:{s:{title:'PRIVATE-RUN',playerName:'PRIVATE-PLAYER'},pins:{}},
 slug:s=>s.toLowerCase().replaceAll(' ','-'),price:(name,rates)=>({div:rates[name]??1}),ordered:s=>[...s.frames].sort((a,b)=>a.t-b.t),
 JACKPOT_DIV:5
})
vm.runInContext(['updates','bug-report','scan-review'].map(read).join('\n;\n')+'\n;globalThis.modules={DesktopUpdates,BugReport,ScanReview}',ctx)
const {DesktopUpdates:U,BugReport:B,ScanReview:R}=ctx.modules
assert.equal(U.newer('v1.4','v1.4-beta'),true)
assert.equal(U.newer('v1.4.0-beta','v1.4-beta'),false)
assert.equal(U.newer('v1.10-beta.10','v1.10-beta.9'),true)
assert.equal(U.newer('v1.10-beta','v1.9'),true)
assert.equal(U.newer('v1.5-beta/redirect','v1.4'),false)
assert.equal(U.version,'v1.4')
assert.equal(U.newer(U.version,'v1.4-beta.3'),true)
assert.equal(U.choose(['v1.4-beta.3','v1.4','v1.4.0'].map(fixture),true),'')
assert.equal(U.visible({latest:'v1.4-beta.3',betas:true},now),false)
assert.equal(U.choose(releases,false),'v1.5')
assert.equal(U.choose(releases,true),'v1.6-beta')
assert.equal(U.choose([fixture('v1.4.1')],false),'v1.4.1')
assert.equal(U.choose([fixture('v1.7"><img>'),{...fixture('v1.8'),draft:true},{...fixture('v1.9'),assets:[]},fixture('v1.1')],true),'')
assert.equal(U.choose([{...fixture('v1.8'),prerelease:true}],false),'')
for(const asset of [
 {state:'uploaded',size:0,name:'Kambingan-Ledger-Windows-x64.zip'},
 {state:'uploaded',size:10,name:'Kambingan-Ledger-Source.zip'},
 {state:'starter',size:10,name:'Kambingan-Ledger-Windows-x64.zip'}
])assert.equal(U.choose([{...fixture('v1.8'),assets:[asset]}],true),'')
U.dialog()
assert.match($('content').innerHTML,/Reviewed strategies · v0\.42/)
assert.match($('content').innerHTML,/Bundled · 22 guides/)
$('modal').open=false
const a=U.run()
assert.equal(U.run(),a)
await a
assert.deepEqual(calls,[['/updates/releases']])
assert.deepEqual(alerts,[['/updates/notice','1']])
assert.equal(store['update-prefs-v1'].notified,'v1.5')
assert.match($('versionBadge').textContent,/Update available v1\.5/)
assert.equal(U.run(),undefined)
assert.equal(alerts.length,1)
assert.equal(guideChecks,1)
assert.equal(store['update-prefs-v1'].betas,false)
assert.match($('releaseNotice').innerHTML,/github.com\/jsusim\/Kambingan-Ledger\/releases\/tag\/v1\.5/)
assert.doesNotMatch($('releaseNotice').innerHTML,/invalid/)
U.dismiss(false)
assert.equal($('versionBadge').textContent,'Desktop v1.4 · Updates')
assert.equal($('releaseNotice').hidden,true)
now+=12*3600000
await U.run()
assert.equal(calls.length,1)
assert.equal(guideChecks,2)
assert.equal($('releaseNotice').hidden,true)
now+=12*3600000
await U.run()
assert.equal(calls.length,2)
assert.equal($('releaseNotice').hidden,false)
assert.equal(alerts.length,2,'Snooze enables a reminder after 24 hours')
now+=86400000
await U.run()
assert.equal(alerts.length,2,'Repeated checks must not repeat a Windows notice')
U.dismiss(true)
await U.run(true)
assert.equal($('releaseNotice').hidden,true)
U.dialog()
$('checkBetas').onchange({target:{checked:true}})
await U.run(true)
assert.match($('releaseNotice').innerHTML,/v1\.6-beta/)
assert.equal(store['update-prefs-v1'].betas,true)
assert.equal(alerts.length,2,'Manual checks only present the result in the dashboard')
$('checkTray').onchange({target:{checked:false}})
releases=[fixture('v1.7')]
now+=86400000
await U.run()
assert.equal(alerts.length,2)
assert.equal(store['update-prefs-v1'].tray,false)
assert.equal($('releaseNotice').hidden,false)
$('checkTray').onchange({target:{checked:true}})
ctx.desktopPost=async()=>{throw Error('Windows notification unavailable')}
now+=86400000
await U.run()
assert.match($('content').innerHTML,/Available · v1\.7/)
await U.run(true)
assert.equal($('releaseNotice').hidden,false)
offline=true
await U.run(true)
assert.match($('releaseNotice').innerHTML,/v1\.7/)
U.dialog()
assert.match($('content').innerHTML,/Couldn’t check GitHub/)
for(const id of ['dailyGuides','checkDaily'])$(id).onchange({target:{checked:false}})
const requests=calls.length,checks=guideChecks
now+=2*86400000
await U.run()
assert.equal(calls.length,requests)
assert.equal(guideChecks,checks)
assert.equal(store['update-prefs-v1'].auto,false)
await U.run(true)
assert.equal(calls.length,requests+1)
const dirty='PRIVATE-PLAYER https://example.invalid/private C:\\Users\\test'
assert.doesNotMatch(B.template({method:dirty,tab:dirty,issue:dirty},{revision:dirty,price:dirty,f8:dirty,width:dirty}),/PRIVATE|invalid|Users/)
B.open()
assert.match($('content').innerHTML,/discord.gg\/qu4JAzJkyA/)
$('bug-tab').value='Fragments'
$('bug-tab').onchange()
await $('bugCopy').onclick()
assert.equal($('clipboard').value,$('bugPreview').value)
assert.match($('clipboard').value,/Fragments/)
assert.match($('clipboard').value,/v1\.4 · Windows x64/)
assert.doesNotMatch($('clipboard').value,/PRIVATE|webhook|https|token/)
assert.equal(calls.length,requests+1)
console.log('Optional release and guide schedules, Windows notices, asset checks, public URLs, reminder, skip, offline fallback and private bug templates passed.')
const s={frames:[]}, rates={'Priced item':5}
const add=(id,q,found={},extra={})=>{
 const frame={id,t:+id,tab:'Currency',q,...extra}
 s.frames.push(frame)
 return R.record(s,frame,found,rates,{})
}
assert.equal(add('1',{'Priced item':25,'Divine Orb':56}).length,0)
assert.equal(add('2',{'Priced item':26,'Divine Orb':57},{unreadable:['Chaos Orb'],unknown:[{row:1,col:6}],full:false}).length,4)
assert.equal(R.valid(s),true)
assert.equal(add('3',{'Priced item':26,'Divine Orb':57}).length,0)
assert.equal(R.count(s),4)
assert.equal(R.resolve(s,s.scanIssues[0],'Chaos Orb',-2),false)
assert.equal(R.resolve(s,s.scanIssues[0],'Chaos Orb',100),true)
assert.equal(s.frames[1].q['Chaos Orb'],100)
assert.equal(R.resolve(s,s.scanIssues[0],'constructor',999),false)
assert.equal(R.resolve(s,s.scanIssues[0],'Cryptic Key',3),true)
assert.equal(s.frames[1].q['Cryptic Key'],3)
assert.equal(s.frames[2].q['Cryptic Key'],undefined)
assert.equal(add('4',{'Divine Orb':570})[0].kind,'change')
assert.equal(add('5',{'Divine Orb':0},{},{tab:'Dump',grid:24,complete:false})[0].kind,'partial')
add('6',{'Divine Orb':0},{},{tab:'Dump',grid:24,complete:true})
assert.equal(add('7',{'Divine Orb':0,'Mirror of Kalandra':1},{},{tab:'Dump',grid:24,complete:true})[0].kind,'jackpot')
assert.equal(R.valid({frames:s.frames,scanIssues:[{id:'2',kind:'unknown',row:4,col:8}]}),false)
assert.equal(R.valid({frames:s.frames,scanIssues:[{id:'deleted',kind:'partial'}]}),false)
const old=s.frames[1];s.frames.splice(1,1);R.forget(s,old)
assert.equal(R.valid(s),true)
assert.equal(R.count(s),3)
console.log('Scan review passed · baseline, jackpot, large changes, unknown flex, manual corrections, grid absence and deleted snapshots.')
const damaged={id:'uncertain',t:9000,capturedAt:8700,tab:'Currency',q:{'Divine Orb':56}}
const run={frames:[damaged]}
R.record(run,damaged,{unreadable:['Cryptic Key'],unknown:[{row:1,col:6}]})
const clean={q:{'Divine Orb':56,'Cryptic Key':3}}
assert.equal(R.repair(run,damaged,clean,9000),false)
assert.equal(R.repair(run,damaged,{q:{'Divine Orb':16,'Cryptic Key':3}},8700),false)
assert.equal(R.repair(run,damaged,{...clean,tab:'Fragments'},8700),false)
assert.equal(R.repair(run,damaged,{...clean,full:false},8700),false)
assert.equal(R.count(run),2)
assert.equal(R.repair(run,damaged,clean,8700),true)
assert.equal(damaged.q['Cryptic Key'],3)
assert.equal(damaged.t,9000)
assert.equal(R.count(run),0)
assert.equal(run.frames.length,1)
console.log('Original-file rescan guards and unchanged checkpoint time passed.')
