'use strict'
// Only a new, opted-in Finish creates an automatic job. The local save holds
// its status, never the webhook or the rendered report. Restoring or reopening
// cannot replay an interrupted request whose delivery was not confirmed.
const AutoPost=(()=>{
 let configured=hasHook===true,options=get('discordOptions',{}),editing=false
 const log=Object.assign(Object.create(null),get('deliveries',{}))
 const pendingRuns=new Map(),sending=new Set()
 const ready=()=>configured&&options.sessions===true
 const marketEnabled=()=>configured&&options.market===true
 const busy=()=>sending.size>0||pendingRuns.size>0||editing
 const link=()=>`<button class="link" data-action="discordSettings">Discord · ${ready()?'Auto':configured?'Manual':'Set up'}</button>`
 const skip=s=>!s.frames.length?'No snapshots':!configured?'No saved webhook':!ready()?'Auto off':''
 const reasons={
  'No snapshots':'No snapshots to report.',
  'No saved webhook':'No webhook was saved in this Windows app.',
  'Auto off':'Automatic reports were off when this run finished.',
  'Unconfirmed':'Delivery unconfirmed. Check the channel before retrying.',
  'Pending':'Delivery was interrupted. Check the channel before retrying.',
  'Check your webhook':'Verify the saved webhook in Discord settings.',
  'Request rejected':'Discord rejected the report (400). Use a regular text channel.',
  'Access denied':'Discord refused access (401/403). Check the channel and webhook.',
  'Webhook missing':'Webhook missing or deleted (404). Save a new one in Discord settings.',
  'Locked':'Windows could not unlock the saved webhook. Paste it again and save.',
  'Rate limited':'Discord is rate limiting this webhook. Try later.',
  'Report is too long':'Report too long. Reduce the included details before trying again.',
  'Formatting failed':'Could not prepare the report. Review the run and try again.',
  'Save failed':'The report was not sent. Resolve the local save error first.'
 }
 const transportReasons={
  12002:'Windows timed out. Check your channel before retrying.',
  12007:'Windows could not resolve discord.com. Check your network or DNS.',
  12029:'Windows could not connect to Discord. Check your connection and proxy.',
  12030:'The connection closed. Check your channel before retrying.',
  12175:'Windows could not verify the secure connection. Check the PC clock and network.',
  12167:'Windows could not load the proxy settings. Check your network.',
  12178:'The Windows proxy service failed. Check your network.'
 }
 const discordReasons={
  10015:'This webhook no longer exists. Copy a current URL from the channel.',
  50027:'The webhook token is invalid. Replace the saved URL.',
  50013:'The webhook lacks permission in this channel. Check Discord channel permissions.',
  50001:'The webhook cannot access this channel. Check where the webhook is linked.',
  50035:'Discord rejected the report format. Copy the report and send it manually.',
  220001:'Use a webhook for a regular text channel. Forum channels require a thread.',
  220004:'This webhook cannot post to a forum. Choose a regular text channel.'
 }
 function label(result){
  if(result==='Sent')return 'Sent'
  if(result==='Desktop')return 'The local app rejected the request. Reopen Ledger from the Windows tray.'
  if(result==='Local timeout')return 'Ledger timed out waiting for the desktop app. Check the channel before retrying.'
  const win=/^Windows ([1-4]) (\d{1,10})$/.exec(result)
  if(win){
   const where=['','setup','send','response','receipt'][+win[1]],code=+win[2]
   const hint=transportReasons[code]||(win[1]==='1'?'Windows could not prepare a secure connection. Reopen Ledger.':'Delivery unconfirmed. Check the channel first.')
   return hint+' (Windows '+where+(code?' '+code:'')+')'
  }
  const discord=/^Discord (\d{3}) (\d{1,6})$/.exec(result)
  if(discord){
   const code=+discord[1],api=+discord[2]
   const hint=discordReasons[api]||(
    code===200||code===204?'No message ID returned. Check the channel before retrying.':
    code===407?'The network proxy requires authentication. Check your Windows proxy.':
    code>=500?'The service did not confirm delivery. Check the channel before trying later.':
    code>=300&&code<400?'The connection was redirected. Check the network and try again.':
    code===403?'Request blocked. Check the channel permissions and network.':
    'Delivery unconfirmed. Check the channel before retrying.')
   return hint+' (HTTP '+code+(api?', Discord '+api:'')+')'
  }
  return Object.hasOwn(reasons,result)?reasons[result]:'No delivery record on this PC.'
 }
 const skipped=state=>['Auto off','No saved webhook','No snapshots'].includes(state)
 function delivery(s){
  const state=log[s.id]
  if(!state)return s.frames.length?'<div class="small">Discord · No automatic delivery record on this PC.</div>':''
  const waiting=pendingRuns.has(s.id),running=sending.has(s.id)
  const text=waiting?'Waiting for the session to save…':running?'Sending…':label(state)
  const retryable=!waiting&&!running&&configured&&state!=='Sent'&&!skipped(state)&&!!s.frames.length
  const settings=!waiting&&!running&&state!=='Sent'&&state!=='No snapshots'
  return `<div class="small klDelivery${state==='Sent'?' pos':''}">Discord · ${esc(text)}
   ${retryable?`<button class="link" data-retry-report="${esc(s.id)}">Retry report</button>`:''}
   ${settings?'<button class="link" data-action="discordSettings">Discord settings</button>':''}</div>`
 }
 function recent(){
  const s=data.history[0],state=s&&log[s.id]
  if(!state||skipped(state)||state==='Sent')return ''
  return `<div class="notice" role="status"><b>Last session · ${esc(s.title)}</b>${delivery(s)}</div>`
 }
 function finishNote(s){
  const reason=skip(s)
  return `<div class="klDispatch"><b>Discord · ${reason?'No automatic report':'Auto'}</b>
   <div class="small">${reason?esc(label(reason)):'Ledger sends this report after saving. Check History for delivery status.'}</div>
   ${reason&&s.frames.length?'<button class="link" id="finishDiscord">Set up automatic reports before finishing</button>':''}</div>`
 }
 let retryAt=Number(get('webhookRetryAt',0))||0
 const cooldown=()=>Math.max(0,Math.ceil((retryAt-Date.now())/1000))
 const message=result=>result==='Rate limited'&&cooldown()?'Discord is rate limiting requests. Wait '+cooldown()+' seconds.':label(result)
 async function send(payload,url=''){
  if(!payload)return 'Report is too long'
  if(!url&&cooldown())return 'Rate limited'
  try{
   const r=await desktopRequest(url?'/once':'/post',{method:'POST',keepalive:true,signal:AbortSignal.timeout(35000),body:(url?url+'\n':'')+JSON.stringify(payload)})
   const reply=await r.json().catch(()=>null)
   if(!reply)return 'Desktop'
   if(r.status===429){
    const delay=Number(reply.retry_after)
    if(!url&&Number.isFinite(delay)&&delay>0){
     retryAt=Date.now()+Math.ceil(delay*1000)
     put('webhookRetryAt',retryAt)
    }
    return 'Rate limited'
   }
   if(r.ok&&reply.ok===true&&reply.id===true)return 'Sent'
   if(Number.isInteger(reply.phase)&&reply.phase>=1&&reply.phase<=4){
    const win=Number.isInteger(reply.win)&&reply.win>=0&&reply.win<=4294967295?reply.win:0
    const api=Number.isInteger(reply.api)&&reply.api>=0&&reply.api<1000000?reply.api:0
    if(reply.phase<4||win&&reply.http===200)return 'Windows '+reply.phase+' '+win
    if(Number.isInteger(reply.http)&&reply.http>=100&&reply.http<=599&&
       (api||![400,401,404].includes(reply.http)))return 'Discord '+reply.http+' '+api
   }
   if(r.status===400)return 'Request rejected'
   if(r.status===401||r.status===403)return 'Access denied'
   if(r.status===404)return 'Webhook missing'
   if(r.status===422)return 'Locked'
  }catch(err){
   // Only fixed labels and numeric diagnostics enter the local delivery log.
   if(err?.name==='TimeoutError'||err?.name==='AbortError')return 'Local timeout'
  }
  return 'Unconfirmed'
 }
 function mark(s,state){
  log[s.id]=state
  put('deliveries',log)
 }
 async function post(s,manual=false){
  if(sending.has(s.id)||!configured||log[s.id]==='Sent')return
  sending.add(s.id)
  let result='Formatting failed'
  try{
   // Automatic jobs already have a Pending marker committed with the run.
   if(manual){
    mark(s,'Pending');render()
    if(!await sync()){result='Save failed';return}
   }
   const r=summarize(s,s.frozen||market.rates,s.frozen?{}:data.pins)
   const payload=DiscordCore.payload(DiscordCore.card(s,r,'session',options))
   result=await send(payload)
  }catch{/* Keep an actionable failure even if rendering an old run fails. */}
  finally{
   sending.delete(s.id)
   mark(s,result)
   toast('Discord · '+message(result));render()
   // Keep the delivery result even when the dashboard is closed soon after Finish.
   await sync()
  }
 }
 function queue(s){
  if(log[s.id]==='Sent'||sending.has(s.id)||pendingRuns.has(s.id))return
  const reason=skip(s)
  mark(s,reason||'Pending')
  if(!reason)pendingRuns.set(s.id,s)
 }
 function flush(){
  for(const [id,run] of pendingRuns){
   pendingRuns.delete(id)
   if(!data.history.includes(run))continue
   const reason=skip(run)
   if(reason)mark(run,reason)
   else void post(run)
  }
 }
 async function retry(id){
  const run=data.history.find(s=>s.id===id)
  if(!run||!run.frames.length||!configured||busy()||!log[id]||log[id]==='Sent'||skipped(log[id]))return
  if(cooldown())return toast(message('Rate limited'))
  if(confirm('Check your channel for a previous copy. Send this run to the currently saved Discord webhook using your current sharing settings?'))await post(run,true)
 }
 async function marketDigest(at,changes){
  if(!marketEnabled()||!changes.length)return 'off'
  const description=changes.slice(0,3).map(x=>x.name+'  ·  '+sign(x.delta)+' Div/h').join('\n')
  const result=await send({embeds:[{title:'Strategy market changes',description,color:0x69d8bb}],allowed_mentions:{parse:[]}})
  return result==='Sent'?'sent':'failed'
 }
 function open(onClose=null){
  if(editing)return toast('Wait for Discord settings to finish saving.')
  const choices={player:'Include player name',strategy:'Include farming strategy',title:'Include session title',items:'Include top gains',wealth:'Include total wealth',market:'Send strategy market alerts'}
  const defaults={player:true,strategy:true,items:true,...options}
  show('Discord reports',`<div class="klDispatch"><b>Automatic session reports · ${ready()?'On':'Off'}</b>
    <div class="small">${configured?'A webhook is saved on this Windows account. Leave the URL blank to keep it.':'This app needs its own webhook. Site settings and history imports don’t include it.'}</div></div>
   <label>Webhook URL<input type="password" id="hookInput" placeholder="https://discord.com/api/webhooks/…" autocomplete="off" spellcheck="false"></label>
   <p class="small">Use a regular Discord text channel. Anyone in the channel can read your reports.</p>
   <div class="desktopChecks">${Object.entries(choices).map(([k,v])=>`<label><input type="checkbox" id="opt-${k}" ${defaults[k]?'checked':''}> ${v}</label>`).join('')}</div>
   <div class="hl"><button id="hookTest">Test webhook</button>${configured?'<button id="hookForget" class="link warn">Forget webhook</button>':''}</div>
   <p class="small">Test sends a fictional sample only. If it fails, share only the error code, never the webhook URL. Choose a save option below to change automatic reports. Windows protects the URL on this PC.</p>
   <div role="status" aria-live="polite" id="hookNote"></div>
   <div class="btnrow"><button id="hookManual">Save with auto off</button><button id="hookSave" class="primary">Save &amp; enable auto-reports</button></div>`,false,onClose)
  const input=$('hookInput'),note=$('hookNote'),test=$('hookTest'),apply=$('hookSave'),manual=$('hookManual'),forget=$('hookForget')
  const controls=[input,test,apply,manual,forget,...Object.keys(choices).map(k=>$('opt-'+k))].filter(Boolean)
  async function action(kind){
   if(busy()){note.textContent='Wait for the current Discord request or session save to finish.';return}
   let raw=input.value.trim()
   if(kind==='forget'){if(!confirm('Remove this saved webhook and stop automatic reports?'))return;raw=''}
   else if((!raw&&!configured)||(raw&&!DiscordCore.endpoint(raw))){note.textContent='Enter a valid Discord webhook URL.';return}
   const sel=Object.fromEntries(Object.keys(choices).map(k=>[k,$('opt-'+k).checked===true]))
   editing=true
   for(const control of controls)control.disabled=true
   try{
    if(kind==='test'){
     note.textContent='Sending sample…'
     const result=await send(DiscordCore.payload(DiscordCore.testReport(sel)),raw)
     note.textContent=result==='Sent'?(raw||!ready()?'Test delivered. Choose Save & enable auto-reports to send future sessions.':'Test delivered. Automatic reports are on.'):message(result)
     return
    }
    note.textContent='Saving settings…'
    if(conflict||!await sync())throw Error()
    if(raw||kind==='forget'){
     // Avoid carrying old sharing consent over to a replacement destination
     // if the process stops between the credential and settings writes.
     if(ready()||marketEnabled()){
      options={...options,sessions:false,market:false}
      put('discordOptions',options)
      if(!await sync())throw Error()
     }
     const result=await desktopPost('/hook',raw)
     if(!result.ok||!(await result.json()).ok)throw Error()
     input.value=''
     configured=!!raw
     retryAt=0;put('webhookRetryAt',0)
     if((await readStore('/hook')===true)!==configured)throw Error()
    }
    const next=configured?{...sel,sessions:kind==='enable'}:{}
    put('discordOptions',next)
    if(!await sync())throw Error()
    options=next
    if($('hookInput')===input)closeModal()
    toast(ready()?'Discord · Auto enabled. Future finished runs with scans will be sent.':configured?'Webhook saved · Automatic reports off':'Webhook removed')
   }catch{
    // A failed or interrupted settings save must not turn a later routine
    // save into an unexpected opt-in.
    if(kind!=='test')put('discordOptions',options)
    note.textContent='Could not confirm settings. Check local storage, reopen Discord settings and try again.'
   }
   finally{editing=false;for(const control of controls)control.disabled=false;render()}
  }
  test.onclick=()=>action('test')
  apply.onclick=()=>action('enable')
  manual.onclick=()=>action('manual')
  if(forget)forget.onclick=()=>action('forget')
 }
 function savedSettings(){return configured?{options:{...options}}:null}
 async function shareOnce(embed,url){
  const result=await send(DiscordCore.payload(embed),url)
  return {ok:result==='Sent',message:result==='Sent'?'Report sent to Discord.':message(result)}
 }
 async function shareSaved(embed,run){
  if(!configured)return {ok:false,message:'Set a webhook in Discord settings first.'}
  if(busy())return {ok:false,message:'Wait for the current Discord request to finish, then check the channel.'}
  const archived=!!run&&data.history.includes(run)
  const key=archived?run.id:Symbol()
  sending.add(key)
  try{
   const result=await send(DiscordCore.payload(embed))
   // A manually recovered report to the saved channel resolves an old
   // failure. One-time personal shares never alter automatic-report history.
   if(archived&&data.history.includes(run)&&log[key]!=='Sent'){
    mark(run,result)
    if(!await sync()&&result==='Sent')return {ok:true,message:'Sent. Delivery status could not be saved. Check the channel before sharing again.'}
   }
   return {ok:result==='Sent',message:result==='Sent'?'Report sent to Discord.':message(result)}
  }finally{sending.delete(key);render()}
 }
 return {savedSettings,shareSaved,shareOnce,init:flag=>{if(flag)open()},link,open,delivery,recent,queue,flush,finishNote,retry,marketDigest,marketEnabled,refresh:()=>{},busy}
})()
