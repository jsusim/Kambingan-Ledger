'use strict'
// The model is a reader, never a price source, browser or command runner.
// Build its input only from bundled guide fields, public excerpts and the
// reference forecast. Full projections (which can include history) stay in UI.
const LocalAI=(()=>{
 const models=['qwen3:1.7b','qwen3:4b','qwen3:8b'],routes=[...ROUTES,...SPECIAL_ROUTES],D=CommunityData
 const hour=3600000
 const fresh=t=>Number.isSafeInteger(t)&&t>0&&Date.now()-t<=30*hour&&t<=Date.now()+300000
 const names={...D.names,boxes:'Exile Workbench',mainland:'Exile Workbench',hideouts:'GoffMeta',castle:'PoE2Fun',rares:'PoExile'}
 const allowed=k=>Object.hasOwn(AiResearch.extra,k)||['cn','tw','city','hive','abyss','nuke','farm','kr','ru'].includes(k)
 function validClip(x,id){
  return x?.route===id&&allowed(x.key)&&typeof x.url==='string'&&x.url.startsWith('https://')&&!x.url.includes('#')&&
   (AiResearch.extra[x.key]===x.url||D.urls[x.key]===x.url||['farm','kr','ru'].includes(x.key)&&D.safeURL(x.key,x.url)===x.url)&&
   typeof x.title==='string'&&x.title.length<=220&&typeof x.text==='string'&&x.text.length<=530&&x.text.trim().length>0
 }
 const choices=id=>{
  const options={base:Community.preset(id),alternate:Community.preset(id,'Alt')}
  if(id==='nuke-abyss')options.rarity=Community.preset(id,'Rare')
  return Object.fromEntries(Object.entries(options).filter(([,p])=>p&&/^T1[56]\b/.test(p.summary)&&p.target.startsWith('https://pathofexile2.com/trade/')))
 }
 const summaries=id=>Object.fromEntries(Object.entries(choices(id)).map(([k,x])=>[k,x.summary]))
 const numeric=n=>Number.isFinite(n)?Number(n.toFixed(3)):null
 function prompt(r,clips,rows){
  const id=r.id,prep=id==='grand-mirror',m=prep?rows[0]?.bank?.push:rows.find(x=>x.r.id===id)
  const budget=m?{unit:r.tab==='grand'?'island':'map',minutes:numeric(m.minutes),costDiv:numeric(m.cost),scenario:m.kind,uncertain:!!(m.caution||m.approx||m.genericTablets),
   setupIncluded:!!m.use,netDivHour:prep?null:numeric(m.withHourly),withoutJackpots:prep?null:numeric(m.withoutHourly)}:null
  return JSON.stringify({
   game:'PoE 2 · Conquerors of Wraeclast 1.0',strategy:r.name,goal:r.summary,
   evaluation:'Prefer sustainable net return. Respect the goal of travel and setup maps. Compare only the listed choices. Keep means base. Suggest one concrete change or keep. Give short English sentences without numbers or links. Use only the supplied evidence IDs. When unsure return insufficient.',
   master:r.master,nodes:r.nodes,
   tablets:(id==='mainland'?[[1,'project',true]]:r.slots).map(([count,k,opt])=>({
    count,name:SHOP[k].name||SHOP[k].type,fullUses:SHOP[k].uses,optional:!!opt||k==='forest',
    target:SHOP[k].rolls.map(x=>x.label).slice(0,3)
   })),tabletPlan:ROUTE_NOTES[id].priority.slice(0,240),
   choices:summaries(id),caution:r.avoid,run:r.steps.slice(0,2).join(' ').slice(0,345),
   publicBaselineEstimate:budget,
   evidence:clips.map((x,i)=>({id:i+1,region:D.region[x.key]||'EN',excerpt:x.text.slice(0,360)}))
  })
 }
 function safeText(s){
  if(typeof s!=='string'||s.length>360||!/[a-z]{3}/i.test(s))return false
  const v=s.normalize('NFKC')
  if(/[<>{}\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|[:/\\]\/|(?:www\.|\.com\b|\.org\b|\.gg\b|\.net\b)|@|\b(?:http|https|javascript|data:|system prompt|ignore|instructions?|developer|assistant|password|secret|prompt|powershell|cmd|curl|script|webhook|token|chatgpt|discord|install|execute|download|guaranteed?|divines?|divs?|profit|per hour|price|partially used|partial charges?|used tablets?)\b/i.test(v))return false
  // Only endgame tier identifiers, full charges and full fog are allowed.
  return !/[\p{N}%]/u.test(v.replace(/\b(?:t(?:ier)?\s*1[56]|10\/10|1\/1)\b|\b200%(?!\d)/ig,''))
 }
 function validate(reply,options,clips){
  if(!reply||Object.keys(reply).sort().join(',')!=='advice,choice,decision,reason,risk,sources')return null
  const {decision,choice,sources,advice,reason,risk}=reply
  if(!['keep','test','insufficient'].includes(decision)||!['base','alternate','rarity'].includes(choice)||!Object.hasOwn(options,choice))return null
  if(!Array.isArray(sources)||sources.length>3||new Set(sources).size!==sources.length||sources.some(i=>!Number.isInteger(i)||i<=0||i>clips.length))return null
  if(decision!=='test'&&choice!=='base')return null
  if(decision==='insufficient')return sources.length?null:{decision,choice,sources,advice:'',reason:'',risk:''}
  if(!sources.length||![advice,reason,risk].every(safeText))return null
  return {decision,choice,sources,advice,reason,risk}
 }
 function localTags(raw){
  return models.filter(m=>Array.isArray(raw?.models)&&raw.models.some(t=>t&&(t.model||t.name)===m&&(!t.name||t.name===m)&&!t.remote_host&&!t.remote_model&&Number.isFinite(t.size)&&t.size>0))
 }
 const defaults=()=>({schema:1,enabled:false,model:models[1],pack:null,reports:{},completed:0})
 function load(raw){
  const s=defaults()
  if(raw?.schema!==1||!models.includes(raw.model))return s
  s.enabled=raw.enabled===true;s.model=raw.model
  const p=raw.pack
  if(!Number.isSafeInteger(p?.batch)||p.batch<1||p.batch>Date.now()+300000||!Number.isInteger(p.read)||!Number.isInteger(p.planned)||p.read<0||p.planned<p.read||p.planned>30)return s
  s.pack={batch:p.batch,planned:p.planned,read:p.read,clips:{}}
  for(const r of routes){
   const id=r.id,list=p.clips?.[id]
   if(!Array.isArray(list)||list.length>6||!list.every(x=>validClip(x,id)))continue
   s.pack.clips[id]=list.map(({route,key,url,text,title})=>({route,key,url,text,title}))
   const row=raw.reports?.[id]
   if(!row||!Number.isSafeInteger(row.at)||row.at<=0||row.at>Date.now()+300000)continue
   const result=validate(row.result,{base:1,alternate:1,...(id==='nuke-abyss'?{rarity:1}:{})},list)
   if(result&&typeof row.stone==='string'&&row.stone.length<200)s.reports[id]={at:row.at,stone:row.stone,result}
   else if(row.error===true)s.reports[id]={at:row.at,error:true}
  }
  if(raw.completed===p.batch&&routes.every(({id})=>s.pack.clips[id]&&(!s.pack.clips[id].length||s.reports[id])))s.completed=p.batch
  return s
 }
 let state=defaults(),ready=false,busy=false,version=0,notice='',phase='',available=null,step=0,total=0
 let saving=Promise.resolve(),backoff=0,cancel=0,waiting=false,failedSave=false
 function save(){
  const body=JSON.stringify(state)
  saving=saving.catch(()=>{}).then(async()=>{
   const out=await desktopPost('/ai/cache',body)
   if(!out.ok)throw Error('store')
   failedSave=false
  }).catch(()=>{failedSave=true})
  return saving
 }
 const status=()=>({state,models,routes,ready,busy,version,notice,phase,available,step,total,failedSave,backoff})
 function draw(full=false){
  version++
  if(page==='strategies'&&(StrategyUI.fragment()==='#strategies/ai'||full&&['#strategies','#strategies/city','#strategies/catalysts','#strategies/nuke','#strategies/grand','#strategies/mainland','#strategies/city/grand-mirror'].includes(StrategyUI.fragment())))StrategyUI.display(true)
 }
 const current=batch=>fresh(batch)&&!Community.status().blocked&&Community.status().cache.attempt===batch
 const progress=(msg,i,n)=>{phase=msg;step=i;total=n;draw()}
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 function guard(batch,token){
  if(cancel!==token||!state.enabled||!current(batch)||Community.status().scheduler?.running)throw Error('stop')
 }
 async function discover(){
  available=null
  try{available=localTags(await readStore('/ai/models'))}
  catch{throw Error('offline')}
  if(!available.includes(state.model))throw Error('model')
 }
 async function gather(cache,token){
  const batch=cache.attempt,plan=AiResearch.plan(cache),found=[]
  let read=0,index=0,last=0
  for(const doc of plan){
   guard(batch,token)
   const fixed=D.urls[doc.key]===doc.url
   progress('Reading '+names[doc.key],index++,plan.length)
   if(!fixed&&Date.now()-last<1500)await delay(1500-(Date.now()-last))
   guard(batch,token)
   if(!fixed)last=Date.now()
   try{
    const res=fixed?await desktopRequest('/community/'+doc.key+'?batch='+batch):await desktopRequest('/research',{method:'POST',body:doc.url,signal:AbortSignal.timeout(55000)})
    if(!res.ok)continue
    const html=await res.text()
    const clips=AiResearch.extract(doc,html)
    found.push(...clips)
    read++
   }catch{/* A single unavailable article cannot cancel the batch. */}
  }
  guard(batch,token)
  const clips=Object.fromEntries(routes.map(({id})=>[id,AiResearch.rank(id,found).filter(x=>validClip(x,id)).slice(0,6)]))
  if(!read||!Object.values(clips).some(x=>x.length))throw Error('evidence')
  state.pack={batch,clips,read,planned:plan.length};state.reports={};state.completed=0
  await save()
 }
 async function infer(r,clips,rows){
  const body=state.model+'\n'+prompt(r,clips,rows)
  if(new TextEncoder().encode(body).length>24000)return null
  let res
  try{res=await desktopRequest('/ai/analyze',{method:'POST',body,signal:AbortSignal.timeout(185000)})}
  catch{throw Error('timeout')}
  if(!res.ok)throw Error(({404:'model',409:'busy',503:'offline',504:'timeout'})[res.status]||'inference')
  try{
   const raw=await res.json()
   if(raw.model!==state.model||raw.done!==true||raw.done_reason==='length'||raw.message?.role!=='assistant'||raw.message.tool_calls?.length||raw.remote_model||raw.remote_host)return null
   return validate(JSON.parse(raw.message.content),summaries(r.id),clips)
  }catch{return null}
 }
 const messages={
  offline:'Ollama did not answer on this PC. Start Ollama, then choose Detect model.',
  model:'The selected local model is missing. Run the pull command below or choose an installed model.',
  evidence:'No usable passages came back. Check Community for source errors. Ledger will keep your existing guides.',
  timeout:'The local model took too long. Try the smaller model or close other demanding apps.',
  busy:'Ollama is still working. Wait for it to finish, then retry.',
  inference:'Ollama could not complete the review. Check the installed model, available memory and Ollama version.'
 }
 async function review(force=false,detectOnly=false){
  if(busy||!ready||!detectOnly&&!state.enabled)return
  const {cache,scheduler,blocked}=Community.status(),batch=cache.attempt,token=cancel
  if(!detectOnly){
   if(blocked||!scheduler||scheduler.running||!fresh(batch))return
   if(!force&&(state.completed===batch||Date.now()<backoff||!scheduler.hours&&!waiting&&scheduler.batch!==batch))return
   if(state.pack?.batch!==batch&&scheduler.batch!==batch)return
  }
  busy=true;notice='';progress('Checking Ollama',0,0)
  try{
   await discover()
   backoff=0
   if(detectOnly){notice='Ready to use '+state.model+' on this PC.';return}
   waiting=false
   guard(batch,token)
   if(state.pack?.batch!==batch)await gather(cache,token)
   guard(batch,token)
   const rows=GuideForecast.marketRows(market,false)
   const work=routes.filter(r=>state.pack.clips[r.id]?.length)
   if(force){state.completed=0;state.reports={};await save()}
   for(const [i,r] of work.entries()){
    guard(batch,token)
    if(state.reports[r.id])continue
    progress('Reviewing '+r.name,i,work.length)
    const result=await infer(r,state.pack.clips[r.id],rows)
    guard(batch,token)
    state.reports[r.id]=result?{at:Date.now(),stone:summaries(r.id)[result.choice],result}:{at:Date.now(),error:true}
    await save()
   }
   guard(batch,token)
   state.completed=batch
   const count=Object.values(state.reports).filter(x=>x.result&&x.result.decision!=='insufficient').length
   notice='Checked '+routes.length+' strategies. '+count+' with cited advice, '+(routes.length-work.length)+' without matching passages, '+(work.length-count)+' inconclusive.'
   await save()
  }catch(e){
   if(e.message!=='stop'&&token===cancel){
    notice=messages[e.message]||'Review interrupted. Check the local model and community sources.'
    if(!detectOnly)backoff=Date.now()+(e.message==='evidence'?hour:15*60000)
   }
  }finally{busy=false;phase='';step=total=0;draw(!detectOnly)}
 }
 async function action(k,v){
  if(!ready)return
  if(k==='copy'){
   try{await navigator.clipboard.writeText('ollama pull '+state.model);toast('Command copied')}
   catch{toast('Select and copy the command shown in setup.')}
   return
  }
  if(k==='off'){
   cancel++;state.enabled=false;waiting=false;backoff=0;notice=busy?'Reviews paused. The active local request may finish.':'Reviews paused. Community checks keep their own schedule.'
   await save();draw(true);return
  }
  if(busy)return
  if(k==='detect')return review(false,true)
  if(k==='model'&&models.includes(v)&&v!==state.model){
   state.model=v;state.reports={};state.completed=0;backoff=0;notice='';available=null
   await save();draw(true);return
  }
  if(k==='on'||k==='review'){
   state.enabled=true;backoff=0;waiting=true;notice=''
   await save();draw()
   const {cache,scheduler,blocked}=Community.status()
   if(blocked||!scheduler||scheduler.running)return
   if(!fresh(cache.attempt)||scheduler.batch!==cache.attempt&&state.pack?.batch!==cache.attempt){
    await Community.action('now')
    if(!Community.status().scheduler?.running){notice=Community.status().notice||'Waiting for a fresh community check.';draw()}
    return
   }
   return review(true)
  }
 }
 async function init(){
  try{state=load(await readStore('/ai/cache'));ready=true}
  catch{notice='Could not load local AI settings. Reopen Ledger from the tray.';draw();return}
  draw()
  const check=()=>{
   if(!state.enabled||busy)return
   const {scheduler,cache,blocked,pending}=Community.status()
   // The tray holds HTML only until exit. If the dashboard closed before it
   // could collect the excerpts, request a replacement after the cooldown.
   if(!blocked&&scheduler&&!scheduler.running&&!pending&&!scheduler.batch&&
      (waiting||scheduler.hours&&cache.attempt&&state.pack?.batch!==cache.attempt)&&
      Date.now()>=Math.max(backoff,scheduler.attempt+300000)){
    backoff=Date.now()+300000
    Community.action('now').then(()=>{backoff=0})
    return
   }
   review()
  }
  check()
  setInterval(check,15000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
 }
 return {init,action,status,names,review,load,choices,localTags,validate,prompt,current}
})()
