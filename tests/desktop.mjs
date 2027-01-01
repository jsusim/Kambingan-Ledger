import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {webcrypto} from 'node:crypto'
const read=name=>fs.readFileSync('web/'+name,'utf8')
const code=fs.readFileSync('native/build/app.js','utf8')
let state=null,generation=0,shot=null,t=0,acks=0,sends=0,conflicting=false
function elem(){
 return {value:'',hidden:false,open:false,classList:{toggle(){},add(){},remove(){}},showModal(){this.open=true},close(){this.open=false},addEventListener(){},contains(){return false},querySelector(){return null},querySelectorAll(){return []},focus(){},add(){},options:[],setAttribute(){}}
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
   if(url==='/state')return Response.json(state)
   if(url==='/community')return Response.json({hours:12,running:false,batch:0,ok:[],attempt:0,next:1000})
   if(url==='/ai/cache'||url==='/guides'||url==='/quotes'||url==='/hook')return Response.json(null)
   if(url==='/hotkey')return Response.json({bound:true,queued:shot?1:0,id:shot?17:0,timestamp:t,error:''})
   if(url.startsWith('/capture?id=')){assert.ok(shot);return {ok:true,blob:async()=>shot}}
   if(url==='/ack'){shot=null;acks++;return Response.json({ok:true})}
   if(url==='/once'||url==='/post'){sends++;return Response.json({ok:true,id:true})}
   if(url.startsWith('/save?rev=')){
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
three.run("$('opt-sessions').checked=true")
await three.nodes.hookTest.onclick()
assert.equal(sends,1)
assert.equal(three.nodes.hookNote.textContent,'Sent')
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
