// Run with node tests/backups.mjs from the source root. No desktop or external requests.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const run=id=>({id,title:id,frames:[],adjust:0,costs:0,maps:0})
const current={s:run('current'),history:[run('existing')],pins:{},revision:2}
const restored={
 s:{...run('restored'),pauses:[[123,null]],frames:[{id:'sample',t:100,tab:'Currency',q:{'Divine Orb':56}}],
  scanIssues:[{id:'sample',kind:'unreadable',name:'Chaos Orb'}]},
 history:[{...run('sent'),pauses:[[45,51]],frozen:{chaos:{div:0.5,source:'Original quote'}}}],
 pins:{chaos:0.25},revision:13
}
const exported={...restored,format:'kambingan-ledger-v1'}
const nodes={}
const $=id=>nodes[id]??={
 options:[{text:''}],value:'',files:[],disabled:false,add(x){this.options.push(x)},
 addEventListener(){},removeEventListener(){}
}
const posts=[]
let approved=false,closed=false,queued=false,postError=0,saveError=0,queueLate=false,race=false
const ctx=vm.createContext({
 fallback:{},knownNames:[],TextEncoder,$,show(){},closeModal(){closed=true},confirm:()=>approved,
 Option:class {constructor(text,value){this.text=text;this.value=value}},
 stamp:()=>'',backupHistory(){},toast(){},render(){},
 storeGen:7,desktopStore:{data:current,deliveries:{sent:'Sent'},preference:'keep'},data:current,
 saveError:false,writing:null,dirty:false,autoDirty:false,busy:false,rev:0,
 demo:null,page:'history',filterTab:'',lastScan:'',skipped:0,cloud:'',conflict:false,
 jobs:[],pending:[],running:false,Companion:{queued:async()=>queued},
 AutoPost:{busy:()=>false,queue:()=>assert.fail('Restore queued a report'),flush:()=>assert.fail('Unexpected report flush')},
 sync:async()=>true,
 readStore:async url=>{
  if(url==='/backups')return [[4,2,1767225600,6],[1,1,1767222500,3]]
  if(url==='/backup?id=1')return {data:restored,preference:'discard',deliveries:{}}
  if(url==='/older?step=1')return {gen:6,doc:{data:restored}}
  if(url==='/older?step=2')return {gen:6,doc:{data:restored}}
  throw Error('Unexpected route '+url)
 },
 desktopPost:async(url,body)=>{
  posts.push({url,body})
  const backup=url.startsWith('/backup?rev=')
  assert.ok(backup||url.startsWith('/save?rev='))
  if(backup&&queueLate)queued=true
  if(backup&&race)ctx.storeGen++
  if(!backup&&saveError===-1)throw Error('Connection interrupted')
  const status=(backup?postError:saveError)||200
  return {ok:status===200,status,json:async()=>({ok:status===200})}
 }
})
for(const file of ['ledger','pause','scan-review','recovery'])vm.runInContext(fs.readFileSync('web/'+file+'.js','utf8'),ctx)
const restore=vm.runInContext('Restore',ctx)
assert.throws(()=>restore.check({...exported,history:[{...run('bad'),pauses:[[0,null]]}]}),/break times/)
assert.throws(()=>restore.check({...exported,s:{...restored.s,scanIssues:[{kind:'partial',id:'missing'}]}}),/scan review/)
restore.open()
await new Promise(resolve=>setImmediate(resolve))
const auto=$('automaticSave'),recent=$('previousSave'),file=$('restoreFile'),preview=$('restorePreview'),button=$('installHistory')
assert.match(auto.options[1].text,/Before restore/)
assert.match(auto.options[2].text,/Before upgrade/)
recent.value='2';await recent.onchange()
assert.match(preview.textContent,/changed/);assert.ok(button.disabled)
recent.value='1';await recent.onchange()
assert.match(preview.textContent,/1 archived/);assert.equal(button.disabled,false)
file.files=[{size:1,text:async()=>'{}'}];await file.onchange()
assert.ok(button.disabled);assert.match(preview.textContent,/Choose/)
let release
file.files=[{size:10,text:()=>new Promise(resolve=>{release=resolve})}]
const obsolete=file.onchange()
auto.value='1';await auto.onchange()
release('{}');await obsolete
assert.match(preview.textContent,/1 price overrides/)
await button.onclick()
assert.equal(posts.length,0);assert.equal(closed,false)
approved=true
queued=true;await button.onclick()
assert.equal(posts.length,0);assert.match(preview.textContent,/pending captures/)
queued=false
postError=500;await button.onclick()
assert.equal(posts.length,1);assert.equal(ctx.data,current);assert.match(preview.textContent,/history is unchanged/)
postError=409;await button.onclick()
assert.equal(posts.length,2);assert.match(preview.textContent,/newer save/)
postError=0;queueLate=true;await button.onclick()
assert.equal(posts.length,3);assert.match(preview.textContent,/pending captures/)
queueLate=queued=false;race=true;await button.onclick()
assert.equal(posts.length,4);assert.match(preview.textContent,/changed during/)
race=false;saveError=500;await button.onclick()
assert.equal(posts.length,6);assert.equal(ctx.data,current);assert.equal(ctx.desktopStore.data,current)
assert.equal(closed,false);assert.equal(ctx.busy,false);assert.equal(ctx.writing,null)
saveError=0;await Promise.all([button.onclick(),button.onclick()])
assert.deepEqual(posts.slice(6).map(x=>x.url),['/backup?rev=8','/save?rev=8'])
assert.equal(posts[6].body,'{}')
const accepted=JSON.parse(posts[7].body)
assert.equal(accepted.preference,'keep')
assert.deepEqual(accepted.deliveries,{sent:'Sent'})
assert.deepEqual(accepted.data,structuredClone(restored))
assert.equal(closed,true);assert.equal(ctx.storeGen,9)
assert.equal(ctx.data.s.id,'restored')
await restore.install(restored)
assert.deepEqual(posts.slice(8).map(x=>x.url),['/backup?rev=9','/save?rev=9'])
const previous=ctx.data
saveError=409
await assert.rejects(restore.install(current),/newer save/)
assert.equal(ctx.data,previous);assert.equal(ctx.conflict,true);assert.equal(ctx.storeGen,10)
ctx.conflict=false;saveError=-1
await assert.rejects(restore.install(current),/unconfirmed/)
assert.equal(ctx.data,previous);assert.equal(ctx.conflict,true);assert.equal(ctx.storeGen,10)
console.log('Restore preview, explicit consent, race handling, settings, no reports and write failures passed.')
