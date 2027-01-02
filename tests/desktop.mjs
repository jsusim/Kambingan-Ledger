import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {webcrypto} from 'node:crypto'
const read=name=>fs.readFileSync('web/'+name,'utf8')
const code=fs.readFileSync('native/build/app.js','utf8')
let hookSaved=false,state=null,generation=0,shot=null,t=0,acks=0,sends=0,conflicting=false
let deliveryMode=200,failedSave=false
const dispatched=[]
function elem(){
 return {value:'',hidden:false,open:false,classList:{toggle(){},add(){},remove(){}},replaceChildren(){this.innerHTML=''},showModal(){this.open=true},close(){this.open=false},listeners:{},addEventListener(k,f){(this.listeners[k]??=[]).push(f)},contains(){return false},querySelector(){return null},querySelectorAll(){return []},focus(){},add(){},options:[],setAttribute(){}}
}
async function boot(){
 const nodes={},pageTab={},locked='a'.repeat(32)
 const window={addEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}})}
 const ctx=vm.createContext({
  console,URL,Blob,TextEncoder,TextDecoder,Response,Intl,crypto:webcrypto,
  location:{hash:'#key='+locked,pathname:'/',search:''},history:{replaceState(){}},
  sessionStorage:{setItem(){}},window,navigator:{},setTimeout(){},setInterval(){},clearTimeout(){},AbortSignal,confirm:()=>true,Option:class{},
  document:{documentElement:{dataset:{ledger:'desktop'}},addEventListener(){},contains(){return false},querySelector(){return null},querySelectorAll(){return []},
   getElementById(id){if(id==='marketDetail')return null;return nodes[id]??=elem()}},
  fetch:async(url,opts)=>{
   assert.equal(opts.headers['X-Ledger-Token'],locked)
   if(url==='/backups')return Response.json([])
   if(url.startsWith('/backup?rev='))return Response.json({ok:true},{status:url==='/backup?rev='+generation?200:409})
   if(url==='/state')return Response.json(state)
   if(url==='/community')return Response.json({hours:12,running:false,batch:0,ok:[],attempt:0,next:1000})
   if(url==='/hook'){
    if(opts.method==='POST'){hookSaved=!!opts.body;return Response.json({ok:true})}
    return Response.json(hookSaved||null)
   }
   if(url==='/ai/cache'||url==='/guides'||url==='/quotes')return Response.json(null)
   if(url==='/hotkey')return Response.json({bound:true,queued:shot?1:0,id:shot?17:0,timestamp:t,error:''})
   if(url.startsWith('/capture?id=')){assert.ok(shot);return {ok:true,blob:async()=>shot}}
   if(url==='/ack'){shot=null;acks++;return Response.json({ok:true})}
   if(url==='/once'||url==='/post'){
    sends++
    const payload=JSON.parse(url==='/post'?opts.body:opts.body.split('\n')[1])
    const last=state?.doc.data.history[0]
    dispatched.push({url,hookSaved,payload,stored:last?.id,marker:state?.doc.deliveries?.[last?.id]})
    if(deliveryMode==='denied-local')return new Response('Request rejected',{status:403})
    if(typeof deliveryMode==='object')return Response.json(deliveryMode,{status:deliveryMode.status||502})
    if(deliveryMode==='interrupt')return new Promise(()=>{})
    if(deliveryMode==='offline')throw Error('offline')
    if(deliveryMode!==200)return Response.json({ok:false,retry_after:15},{status:deliveryMode})
    return Response.json({ok:true,id:true})
   }
   if(url.startsWith('/save?rev=')){
    if(failedSave)return Response.json({ok:false},{status:500})
    if(conflicting||url!=='/save?rev='+generation)return Response.json({},{status:409})
    state={gen:++generation,doc:JSON.parse(opts.body)};return Response.json({ok:true})
   }
   if(url.startsWith('/feed/'))throw Error('Offline fixture')
   throw Error('Unexpected URL '+url)
  }
 })
 await vm.runInContext(code.replace(";document.getElementById('boot').hidden=true",`;document.getElementById('boot').hidden=true
   globalThis.run=(s)=>eval(s)
 `),ctx)
 await new Promise(r=>setImmediate(r))
 if(!nodes.boot?.hidden)throw Error(nodes.boot?.textContent||'Failed to boot')
 return {run:ctx.run,ctx,nodes}
}
const one=await boot(),run=one.run
assert.match(one.nodes.session.innerHTML,/F8/)
assert.match(one.nodes.session.innerHTML,/Restore history/)
assert.ok(!one.nodes.session.innerHTML.includes('Sign in'))
// Exercise the actual embedded navigation, graphics and strategy dialog.
const initialData=run("JSON.stringify(data)")
const openSection=section=>{
 one.ctx.location.hash='#strategies/'+section
 run("page='strategies';StrategyUI.syncSection();StrategyUI.display(true)")
 return one.nodes.strategies.innerHTML
}
assert.match(openSection('catalysts'),/City Breach without Delirium/)
assert.match(openSection('setups'),/45 of 45 setups/)
const clickPlan=plan=>{
 const button={dataset:{plan}}
 const target={closest:s=>s==='button'?button:null}
 for(const listener of one.nodes.strategies.listeners.click)listener({target})
 return one.nodes.strategies.innerHTML
}
const plans=run('[...ROUTES,...SPECIAL_ROUTES].map(r=>r.id)')
assert.equal(plans.length,22)
for(const plan of plans){
 const html=clickPlan(plan)
 assert.ok(html.includes('data-run="'+plan+'"'),plan)
 assert.ok(html.includes('data-route="'+plan+'" aria-pressed="true"'),plan)
 assert.doesNotMatch(html,/NaN|href="undefined"/,plan)
 assert.ok(run('strategyLabel({strategy:'+JSON.stringify(plan)+'})'),plan)
}
assert.equal(run("JSON.stringify(data)"),initialData)
assert.equal(sends,0)
one.ctx.location.hash=''
run("page='session';render()")
const sample=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):{
 format:'kambingan-ledger-v1',revision:1,pins:{},s:run('session()'),history:[run('session()')]}
one.ctx.backup=sample
assert.throws(()=>run('Restore.check({...backup,format:"other"})'))
assert.throws(()=>run('Restore.check({...backup,pins:{test:-5}})'))
await run('Restore.install(Restore.check(backup))')
assert.equal(sends,0)
assert.equal(state.doc.data.history.length,sample.history.length)
for(let i=0;i<sample.history.length;i++)assert.equal(JSON.stringify(state.doc.data.history[i]),JSON.stringify(sample.history[i]))
assert.equal(JSON.stringify(state.doc.data.s),JSON.stringify(sample.s))
const two=await boot()
assert.equal(two.run('data.history.length'),sample.history.length)
for(const page of ['session','timeline','history','tabs','liquidation','analytics','strategies','changelog']){
 try{two.run(`page='${page}';render()`)}catch(e){console.log(page);throw e}
}
console.log('Startup, backup validation, exact archive restore, no reporting during restore, relaunch and navigation passed.')
two.run(`page='session';data.s=session();data.pins={'breach-splinter':0.1}
 decode=async file=>({...file,getContext:()=>({getImageData:()=>file})})
`)

const templates=JSON.parse(read('currency.js').match(/const prototypes=(\[.*\])/)[1])
const slots=[
 [244,232],[305,232],[365,232],
 [84,321],[150,321],[90,388,111,111],[304,321],[278,388,111,111],
 [466,266,111,111],[466,388,111,111],
 [55,542],[123,542,111],[244,542],[331,542],[398,542],[466,542],[553,542],
 [244,643],[305,643],[365,643]
]
function fixture(stacks,covered=-1){
 const width=720,height=790,data=new Uint8ClampedArray(width*height*4)
 const dot=(x,y,v)=>data.fill(v,4*(width*(y+11)+x+19),4*(width*(y+11)+x+19)+3)
 slots.forEach(([x,y,w=58,h=58],i)=>{
  if(i===covered)return
  for(let dx=0;dx<w;dx++)for(let dy=0;dy<h;dy++){
   const edge=dx===0||dy===0||dx===w-1||dy===h-1
   dot(x+dx,y+dy,edge?127:((dy+dx)%13)+5)
  }
  if(!stacks[i])return
  let start=x+8
  for(const ch of String(stacks[i])){
   const [gw,pixels]=templates[Number(ch)]
   for(let j=0;j<pixels.length;j++)dot(start+j%gw,y+5+Math.floor(j/gw),70+parseInt(pixels[j],16)*12)
   start+=gw
  }
 })
 return {width,height,data}
}
t=3600000;shot=fixture({3:513,13:55,15:1})
await two.run('Companion.poll()')
assert.equal(acks,1)
assert.equal(state.doc.data.s.frames[0].q['Breach Splinter'],513)
assert.equal(state.doc.data.s.frames[0].q["Raven's Reflection"],1)
assert.equal(state.doc.data.s.frames[0].tab,'Fragments')
t=3600500;shot=fixture({3:513,13:55,15:1})
await two.run('Companion.poll()');assert.equal(acks,2)
assert.equal(state.doc.data.s.frames.length,1)
t=5400000;shot=fixture({3:570,13:55,15:1})
await two.run('Companion.poll()')
assert.equal(acks,3)
assert.equal(state.doc.data.s.frames.length,2)
assert.equal(two.run('summarize(data.s,prices(),pins()).rate'),11.4)
two.run('newSession()')
two.nodes.modal.open=true
await two.nodes.apply.onclick()
if(!two.nodes.useSavedPrices.hidden)await two.nodes.useSavedPrices.onclick()
await two.run('sync()')
assert.equal(state.doc.data.history.length,sample.history.length+1)
assert.equal(sends,0)
console.log('F8 capture, OCR, durable ack, duplicate suppression, finish and hourly rates passed.')
conflicting=true
t=9200000;shot=fixture({3:575})
await two.run('Companion.poll()')
assert.equal(acks,3)
assert.equal(two.run('conflict'),true)
console.log('Save conflict did not acknowledge the pending image.')

conflicting=false
shot=null
const three=await boot()
three.run("AutoPost.open()")
const fictitious='https://discord.com/api/webhooks/'+'1'.repeat(18)+'/'+'T'.repeat(45)
three.nodes.hookInput.value=fictitious

await three.nodes.hookTest.onclick()
assert.equal(sends,1)
assert.match(three.nodes.hookNote.textContent,/Test delivered/)
assert.equal(hookSaved,false)
await three.nodes.hookSave.onclick()
assert.equal(JSON.stringify(state).includes(fictitious),false)
three.run("data.s=session();data.s.frames=JSON.parse(JSON.stringify(data.history[0].frames));newSession()")
three.nodes.modal.open=true
await three.nodes.apply.onclick()
if(!three.nodes.useSavedPrices.hidden)await three.nodes.useSavedPrices.onclick()
await three.run("sync()")
await new Promise(r=>setImmediate(r))
await three.run("sync()")
assert.equal(sends,2)
assert.equal(JSON.stringify(state).includes(fictitious),false)
console.log('Mock Discord test, single session delivery and separation of webhook from ledger passed.')

three.run("DiscordReport.open(data.history[0],summarize(data.history[0],prices(),pins()))")
assert.equal(three.nodes.drDestination.value,'saved')
assert.equal(three.nodes.drHook.value,'')
assert.equal(three.nodes.drSend.disabled,false)
await three.nodes.drSend.onclick({detail:1})
assert.equal(sends,3)
assert.equal(three.nodes.drSend.disabled,true)
console.log('Mock manual report used the configured destination without exposing the URL.')

// v1.2 documents have neither pauses nor scanIssues. Start a fresh offline
// ledger, exercise the compiled dashboard and round trip a v1.4 backup.
hookSaved=false;state=null;generation=0
const four=await boot()
const prep=`decode=async file=>({...file,getContext:()=>({getImageData:()=>file})})`
four.run(prep)
four.run("data.pins={'breach-splinter':0.1};data.s=session()")
t=7200000;shot=fixture({3:500,13:55,15:1},15)
await four.run('Companion.poll()')
assert.equal(four.run('ScanReview.count(data.s)'),1)
assert.match(four.nodes.review.innerHTML,/Reflection/)
assert.equal(four.run("SessionPause.change(data.s,'pause',8100000)"),'')
await four.run('save();sync()')
const five=await boot()
five.run(prep)
assert.equal(five.run('SessionPause.paused(data.s)'),true)
assert.equal(five.run('ScanReview.count(data.s)'),1)
assert.equal(five.run("SessionPause.change(data.s,'resume',9000000)"),'')
five.run('ScanReview.open()')
five.run("$('checkQty0')").value='1'
five.nodes.correct0.onclick()
assert.equal(five.run('ScanReview.count(data.s)'),0)
assert.equal(five.run("data.s.frames[0].q[\"Raven's Reflection\"]"),1)
assert.equal(five.run("data.s.frames[0].t"),7200000)
t=10800000;shot=fixture({3:590,13:55,15:1})
await five.run('Companion.poll()')
assert.equal(five.run('summarize(data.s,prices(),pins()).rate'),9)
assert.equal(five.run('summarize(data.s,prices(),pins()).activeRate'),12)
five.ctx.img={...fixture({3:590,13:55,15:1},15),type:'image/png',name:'local.png',lastModified:14400000}
await five.run("Batch.open([img])")
five.nodes.when.value=new Date(14400000).toISOString()
five.nodes.batchSave.onclick()
assert.equal(five.run('ScanReview.count(data.s)'),1)
const saved=await five.run('save();sync()')
assert.ok(saved)
const six=await boot()
six.run("newSession()")
assert.match(six.nodes.content.innerHTML,/Finish as an estimate/)
await six.nodes.apply.onclick()
assert.equal(six.run('data.history.length'),0)
six.run("$('asEstimate')").checked=true
await six.nodes.apply.onclick()
if(!six.nodes.useSavedPrices.hidden)await six.nodes.useSavedPrices.onclick()
await six.run('sync()')
assert.equal(six.run('data.history.length'),1)
assert.match(six.run('historyPage()'),/Estimate · 1 unresolved/)
assert.match(six.run("DiscordCore.card(data.history[0],summarize(data.history[0],prices(),pins()),'session',{}).footer.text"),/1 unresolved/)
assert.equal(six.run('ScanReview.count(data.s)'),0)
assert.equal(six.run('data.s.pauses'),undefined)
const seven=await boot()
await seven.run("Restore.install(Restore.check({...data,format:'kambingan-ledger-v1'}))")
assert.equal(seven.run('ScanReview.count(data.history[0])'),1)
assert.equal(seven.run('data.history[0].pauses[0][1]'),9000000)
assert.equal(sends,3)
console.log('Desktop v1.4 · F8 obstruction, correction, pause/relaunch, batch, explicit estimate, History, Discord preview and recovery passed.')
state.backupBlocked=true
const eight=await boot()
assert.match(eight.nodes.modalTitle.textContent,/export only/)
assert.equal(eight.nodes.safeExport.onclick,eight.run('backupHistory'))
assert.equal(eight.nodes.close.hidden,true)
assert.equal(sends,3)
console.log('Failed upgrade backup opens export-only mode with no automatic report.')

// No stored screenshots. Generate the two independent signals for the Sac
// slot separately, with another 19 slots to exercise the actual grid fit.
function sacTestImage(number,body){
 const pic=fixture({3:671,5:number,12:11,13:32,15:1})
 for(let y=25;y<100;y++)for(let x=12;x<99;x++){
  const at=((y+11+388)*pic.width+x+19+90)*4
  const stripe=(x+2*y)%27<4,gray=32+(x+y)%34
  if(body==='dim'&&stripe)pic.data.set([gray,gray,gray],at)
  if(body==='gray')pic.data.set([125,125,125],at)
  if(body==='tint')pic.data.set([95,60,143],at)
  if(body==='upper'&&y>54)continue
  if(body==='art'||body==='upper')pic.data.set(stripe?[156,108,184]:[gray+20,gray+21,gray+22],at)
 }
 return pic
}
hookSaved=false;state=null;generation=0;shot=null
const fixed=await boot()
fixed.run(prep)
fixed.run("data.pins={'breachlord-sac':7}")
const sac='Breachlord Sac'
const capture=async(img,time)=>{
 shot=img;t=time
 await fixed.run('Companion.poll()')
 assert.equal(shot,null)
 return state.doc.data.s.frames.at(-1)
}
const latestRate=()=>fixed.run('summarize(data.s,prices(),pins()).rate')
const issueCount=()=>fixed.run('ScanReview.count(data.s)')
const scan=img=>{fixed.ctx.testPic=img;return fixed.run('FixedTabs.scan(testPic)')}
for(const body of ['gray','tint','upper','dim']){
 const result=scan(sacTestImage(3,body))
 assert.equal(result.q[sac],undefined)
 assert.ok(result.unreadable.includes(sac))
 assert.equal(result.q["Raven's Reflection"],1)
}
assert.equal(scan(sacTestImage(null,'art')).q[sac],undefined)
assert.equal(scan(sacTestImage(12,'art')).q[sac],12)
assert.equal((await capture(sacTestImage(null,'dim'),3600000)).q[sac],0)
assert.equal((await capture(sacTestImage(1,'dim'),7200000)).q[sac],undefined)
assert.equal(latestRate(),0)
assert.equal(issueCount(),1)
assert.match(fixed.nodes.review.innerHTML,/Breachlord Sac/)
fixed.run('ScanReview.open()')
fixed.nodes.emptySac0.onclick()
await fixed.run('sync()')
assert.equal(state.doc.data.s.frames.at(-1).q[sac],0)
assert.equal(issueCount(),0)
assert.equal((await capture(sacTestImage(2,'art'),10800000)).q[sac],2)
assert.equal(latestRate(),7)
assert.equal(fixed.run('GuideForecast.cutoff()'),5)
assert.equal(fixed.run('data.s.scanIssues[0].kind'),'jackpot')
assert.equal(fixed.run('data.s.scanIssues[0].name'),sac)
assert.equal(issueCount(),1)
assert.equal((await capture(sacTestImage(3,'dim'),14400000)).q[sac],undefined)
assert.equal(fixed.run("summarize(data.s,prices(),pins()).rows.find(i=>i.name==='Breachlord Sac').last"),2)
assert.equal(issueCount(),2) // The previous 7-Div change and this unreadable capture.
assert.equal(fixed.run('data.s.scanIssues[1].kind'),'unreadable')
fixed.ctx.img={...sacTestImage(4,'dim'),type:'image/png',name:'fragment.png',lastModified:18000000}
const entry=await fixed.run('Batch.read(img)')
assert.equal(entry.q[sac],undefined)
assert.ok(entry.checks.unreadable.includes(sac))
assert.equal(sends,3)
console.log('Sac guard passed · empty slot, number overlay, missing number, tint, partial art, F8, batch, zero confirmation and net returns.')

// F8 and batch use the same saved custom marker, including resized review.
hookSaved=false;state=null;generation=0;shot=null
const customLayout=await boot()
customLayout.run(prep)
customLayout.run(`FixedTabs.scan=CurrencyScanner.scan=GridImport.scan=()=>null
 match=canvas=>({name:'Custom stash',slots:[{name:'Divine Orb',r:[12,14,8,9]}],scaled:canvas.scaled})
 scanSlot=()=>({name:'Divine Orb',ok:true,value:'4'})`)
t=3600000;shot={width:1200,height:900}
await customLayout.run('Companion.poll()')
assert.equal(shot,null)
assert.equal(customLayout.run('data.s.frames[0].q["Divine Orb"]'),4)
assert.equal(customLayout.run('data.s.frames[0].tab'),'Custom stash')
assert.equal(customLayout.run('data.s.frames[0].via'),'Companion')
t=5400000;shot={width:1600,height:1200,scaled:true}
await customLayout.run('Companion.poll()')
assert.ok(shot)
assert.match(customLayout.run('pending[0].reason'),/size changed/)
assert.equal(customLayout.run('data.s.frames.length'),1)
assert.equal((await customLayout.run('Batch.read({scaled:true})')).scaled,true)
console.log('Custom F8 route and resized capture pending review passed.')

// Run the packaged JS, allowing only in-process HTTP fixtures. Reopening
// uses the last acknowledged save and the native configured flag.
hookSaved=false;state=null;generation=0;shot=null
const sendStart=sends
async function settle(ui){
 await new Promise(r=>setImmediate(r))
 await ui.run('sync()')
 await new Promise(r=>setImmediate(r))
}
async function finish(ui,withShots=true){
 ui.run(withShots?'data.s=demoSession();newSession()':'data.s=session();data.s.maps=2;newSession()')
 ui.nodes.apply.disabled=false
 await ui.nodes.apply.onclick()
 if(!ui.nodes.useSavedPrices.hidden)await ui.nodes.useSavedPrices.onclick()
 await settle(ui)
 return ui.run('data.history[0].id')
}
const setup=await boot()
const noHook=await finish(setup)
assert.equal(state.doc.deliveries[noHook],'No saved webhook')
assert.equal(sends,sendStart)
setup.run('AutoPost.open()')
setup.nodes.hookInput.value=fictitious
await setup.nodes.hookManual.onclick()
assert.equal(state.doc.discordOptions.sessions,false)
assert.equal(hookSaved,true)
const off=await finish(setup)
assert.equal(state.doc.deliveries[off],'Auto off')
assert.match(setup.run('historyPage()'),/Automatic reports were off/)
assert.equal(sends,sendStart)
setup.run('AutoPost.open()')
setup.nodes.hookInput.value=''
await setup.nodes.hookSave.onclick()
assert.equal(state.doc.discordOptions.sessions,true)
assert.doesNotMatch(JSON.stringify(state.doc),/discord\.com\/api\/webhooks/)
const reopened=await boot()
assert.match(reopened.run('AutoPost.link()'),/Discord · Auto/)
assert.equal(sends,sendStart)
const empty=await finish(reopened,false)
assert.equal(state.doc.deliveries[empty],'No snapshots')
assert.equal(sends,sendStart)
const ok=await finish(reopened)
assert.equal(state.doc.deliveries[ok],'Sent')
assert.equal(sends,sendStart+1)
const dispatch=dispatched.at(-1)
assert.equal(dispatch.url,'/post')
assert.equal(dispatch.hookSaved,true)
assert.equal(dispatch.stored,ok)
assert.equal(dispatch.marker,'Pending')
assert.match(dispatch.payload.embeds[0].author.name,/Farming report/)
assert.deepEqual(dispatch.payload.allowed_mentions.parse,[])
assert.doesNotMatch(JSON.stringify(dispatch.payload),/Exile_01|webhooks|fixture-local-key/)
await reopened.run('AutoPost.retry(data.history[0].id)')
assert.equal(sends,sendStart+1)
console.log('Packaged Discord · setup, disabled, missing, empty run, opt in, relaunch, save before send and duplicate prevention passed.')
const failedAt=sends
failedSave=true
const unsaved=await finish(reopened)
assert.equal(sends,failedAt)
assert.notEqual(state.doc.data.history[0].id,unsaved)
failedSave=false
await settle(reopened)
assert.equal(state.doc.deliveries[unsaved],'Sent')
assert.equal(sends,failedAt+1)
for(const [mode,status] of [[400,'Request rejected'],[403,'Access denied'],[404,'Webhook missing'],[422,'Locked'],['offline','Unconfirmed']]){
 deliveryMode=mode
 const failed=await finish(reopened)
 assert.equal(state.doc.deliveries[failed],status)
 assert.match(reopened.run('AutoPost.delivery(data.history[0])'),/Retry report/)
 assert.match(reopened.nodes.session.innerHTML,/Last session/)
 const current=sends
 deliveryMode=200
 await reopened.run('Promise.all([AutoPost.retry(data.history[0].id),AutoPost.retry(data.history[0].id)])')
 await settle(reopened)
 assert.equal(sends,current+1)
 assert.equal(state.doc.deliveries[failed],'Sent')
}
deliveryMode='interrupt'
const interrupted=await finish(reopened)
assert.equal(state.doc.deliveries[interrupted],'Pending')
const beforeRestart=sends
deliveryMode=200
const restarted=await boot()
assert.equal(sends,beforeRestart)
assert.match(restarted.run('AutoPost.delivery(data.history[0])'),/interrupted/)
assert.match(restarted.run('historyPage()'),/Retry report/)
await restarted.run('AutoPost.retry(data.history[0].id)')
await settle(restarted)
assert.equal(state.doc.deliveries[interrupted],'Sent')
assert.equal(sends,beforeRestart+1)
deliveryMode=429
const limited=await finish(restarted)
assert.equal(state.doc.deliveries[limited],'Rate limited')
assert.ok(state.doc.webhookRetryAt>Date.now())
const limitedSends=sends
await restarted.run('AutoPost.retry(data.history[0].id)')
assert.equal(sends,limitedSends)
restarted.run('AutoPost.open()')
await restarted.nodes.hookForget.onclick()
assert.equal(hookSaved,false)
assert.equal(state.doc.webhookRetryAt,0)
assert.match(restarted.run('AutoPost.link()'),/Set up/)
assert.equal(sends,limitedSends)
console.log('Packaged Discord · failed save, rejected and interrupted sends, manual retry, rate limits, restart and removal passed.')

// Enabling from Finish must preserve the interrupted form. Test failures
// that also affect the saved reports use the very same diagnostic flow.
deliveryMode=200;shot=null
// Reuse the saved test profile with a cached beta notice. An upgrade must
// keep the ledger and release preferences without replaying any old runs.
state.doc['update-prefs-v1']={auto:false,betas:true,latest:'v1.3-beta.3'}
const importedIds=state.doc.data.history.map(r=>r.id)
const flow=await boot()
assert.deepEqual(Array.from(flow.run('data.history.map(r=>r.id)')),importedIds)
assert.equal(sends,limitedSends)
assert.equal(flow.run('DesktopUpdates.version'),'v1.4')
assert.equal(flow.run('Changelog.latest'),'1.4')
assert.equal(flow.nodes.releaseNotice.hidden,true)
flow.run('DesktopUpdates.dialog()')
assert.match(flow.nodes.content.innerHTML,/id="checkBetas" type="checkbox" checked/)
assert.doesNotMatch(flow.nodes.content.innerHTML,/id="checkDaily" type="checkbox" checked/)
assert.doesNotMatch(flow.nodes.content.innerHTML,/View update/)
flow.ctx.trial=fictitious
assert.ok(flow.run("DiscordCore.endpoint(trial+'?wait=true')"))
assert.equal(flow.run("DiscordCore.endpoint(trial+'?wait=false')"),null)
flow.run('data.s=demoSession();newSession()')
flow.nodes.finishPlayer.value='Test alias'
flow.nodes.nextStrategy.value='Next strategy'
flow.ctx.document.getElementById('title').value='Future run'
flow.nodes.finishDiscord.onclick()
flow.nodes.hookInput.value=fictitious
deliveryMode={phase:2,win:12007,http:0,api:0,raw:fictitious}
await flow.nodes.hookTest.onclick()
assert.match(flow.nodes.hookNote.textContent,/12007/)
assert.ok(!flow.nodes.hookNote.textContent.includes(fictitious))
assert.equal(hookSaved,false)
assert.equal(dispatched.at(-1).url,'/once')
await flow.nodes.hookSave.onclick()
flow.nodes.modal.onclose()
assert.equal(flow.nodes.finishPlayer.value,'Test alias')
assert.equal(flow.nodes.title.value,'Future run')
assert.equal(flow.nodes.nextStrategy.value,'Next strategy')
assert.match(flow.nodes.content.innerHTML,/Discord · Auto/)
flow.run('AutoPost.open()')
flow.nodes.hookInput.value=''
for(const [mode,hint] of [
 [{phase:1,win:12029,http:0,api:0},/12029/],
 [{phase:4,win:0,http:401,api:50027,status:401},/50027/],
 [{phase:4,win:0,http:400,api:220001,status:400},/Forum/],
 [{phase:4,win:0,http:200,api:0},/No message ID/],
 ['denied-local',/local app/],
 [200,/Test delivered/]
]){
 deliveryMode=mode
 await flow.nodes.hookTest.onclick()
 assert.equal(dispatched.at(-1).url,'/post')
 assert.match(flow.nodes.hookNote.textContent,hint)
}
deliveryMode={phase:2,win:12175,http:0,api:0,raw:fictitious}
const tls=await finish(flow)
assert.equal(state.doc.deliveries[tls],'Windows 2 12175')
assert.match(flow.run('historyPage()'),/12175/)
assert.match(flow.run('historyPage()'),/Share to Discord/)
assert.ok(!JSON.stringify(state).includes(fictitious))
console.log('Packaged Discord · setup at Finish, retained fields, saved-channel test, error diagnostics and redaction passed.')

deliveryMode=200
flow.run('Reports.open("1",true)')
const recoveredAt=sends
await flow.nodes.drSend.onclick({detail:1})
await settle(flow)
assert.equal(sends,recoveredAt+1)
assert.equal(state.doc.deliveries[tls],'Sent')
assert.doesNotMatch(flow.run('AutoPost.delivery(data.history[0])'),/Retry report/)
await flow.run('AutoPost.retry(data.history[0].id)')
assert.equal(sends,recoveredAt+1)
console.log('History · manual recovery to saved channel clears a failed report and suppresses an extra retry.')
