'use strict'
// The secret stays in Windows DPAPI. The UI receives only a configured flag.
// Never post on startup, restore, routine saves, retries or price discovery.
const AutoPost=(()=>{
 let configured=!!hasHook,options=get('discordOptions',{}),log=get('deliveries',{}),pendingRuns=new Map(),sending=new Set()
 const ready=()=>configured&&options.sessions
 const marketEnabled=()=>!!(configured&&options.market)
 const link=()=>`<button class="link" data-action="discordSettings">Discord${ready()?' · Auto':''}</button>`
 const delivery=s=>log[s.id]?`<div class="small">Discord · ${esc(log[s.id])}${log[s.id]==='Unconfirmed'&&configured?` <button class="link" data-retry-report="${esc(s.id)}">Retry</button>`:''}</div>`:''
 const finishNote=()=>`<p class="small">${ready()?'After saving, Ledger sends this report to your configured Discord channel.':'Automatic Discord reports are off.'}</p>`
 async function send(payload,url=''){
  if(!payload)return 'Report is too long'
  try{
   const r=await desktopPost(url?'/once':'/post',(url?url+'\n':'')+JSON.stringify(payload))
   if(r.ok&&(await r.json()).ok)return 'Sent'
   if(r.status===429)return 'Rate limited'
   if([400,401,403,404].includes(r.status))return 'Check your webhook'
  }catch{}
  return 'Unconfirmed'
 }
 async function post(s){
  if(sending.has(s.id)||!configured)return
  sending.add(s.id)
  try{
   const r=summarize(s,s.frozen||market.rates,s.frozen?{}:data.pins)
   const result=await send(DiscordCore.payload(DiscordCore.card(s,r,'session',options)))
   log[s.id]=result
   put('deliveries',log)
   toast('Discord · '+result);render()
  }finally{sending.delete(s.id)}
 }
 function queue(s){if(ready()&&s.frames.length)pendingRuns.set(s.id,s)}
 function flush(){
  for(const [id,run] of pendingRuns){
   pendingRuns.delete(id)
   if(ready()&&data.history.includes(run))post(run)
  }
 }
 async function retry(id){
  const run=data.history.find(s=>s.id===id)
  if(run&&confirm('Check your channel for the previous attempt first. Send this report again?'))await post(run)
 }
 async function marketDigest(at,changes){
  if(!marketEnabled()||!changes.length)return 'off'
  const description=changes.slice(0,3).map(x=>x.name+'  ·  '+sign(x.delta)+' Div/h').join('\n')
  const result=await send({embeds:[{title:'Strategy market changes',description,color:0x69d8bb}],allowed_mentions:{parse:[]}})
  return result==='Sent'?'sent':'failed'
 }
 function open(){
  const choices={sessions:'Send each finished session',player:'Include player name',strategy:'Include farming strategy',title:'Include session title',items:'Include top gains',wealth:'Include total wealth',market:'Send strategy market alerts'}
  const defaults={player:true,strategy:true,items:true,...options}
  show('Discord reports',`<p>${configured?'Webhook saved for this Windows user. Leave the field empty to keep it.':'Add your own Discord webhook to share reports.'} Anyone with access to that channel can read them.</p>
  <label>Webhook URL<input type="password" id="hookInput" placeholder="https://discord.com/api/webhooks/…" autocomplete="off" spellcheck="false"></label>
  <div class="desktopChecks">${Object.entries(choices).map(([k,v])=>`<label><input type="checkbox" id="opt-${k}" ${defaults[k]?'checked':''}> ${v}</label>`).join('')}</div>
  <p class="small">Windows protects the saved URL for this user. History backups never contain the URL. Test sends a sample using fictional data.</p>
  <div role="status" id="hookNote"></div><div class="btnrow"><button id="hookTest">Test webhook</button>${configured?'<button id="hookForget">Forget</button>':''}<button id="hookSave" class="primary">Save settings</button></div>`)
  const input=$('hookInput'),note=$('hookNote'),test=$('hookTest'),apply=$('hookSave')
  async function action(kind){
   let raw=input.value.trim()
   if(kind==='forget'){if(!confirm('Remove this saved webhook and stop automatic reports?'))return;raw=''}
   else if((!raw&&!configured)||(raw&&!DiscordCore.endpoint(raw))){note.textContent='Enter a valid Discord webhook URL.';return}
   const sel=Object.fromEntries(Object.keys(choices).map(k=>[k,$('opt-'+k).checked]))
   test.disabled=apply.disabled=true
   if($('hookForget'))$('hookForget').disabled=true
   try{
    if(kind==='test'){
     note.textContent='Sending sample…'
     note.textContent=await send(DiscordCore.payload(DiscordCore.testReport(sel)),raw)
     return
    }
    if(raw||kind==='forget'){
     let result=await desktopPost('/hook',raw)
     if(!result.ok)throw Error()
     configured=!!raw
    }
    options=configured?sel:{}
    put('discordOptions',options)
    if(!await sync())throw Error()
    if($('hookInput')===input)closeModal()
    toast(configured?'Discord settings saved':'Webhook removed');render()
   }catch{note.textContent='Could not save settings. Check local storage.'}
   finally{test.disabled=apply.disabled=false;if($('hookForget'))$('hookForget').disabled=false}
  }
  test.onclick=()=>action('test')
  apply.onclick=()=>action('save')
  if($('hookForget'))$('hookForget').onclick=()=>action('forget')
 }
 function savedSettings(){return configured?{options:{...options}}:null}
 async function shareSaved(embed){
  if(!configured)return {ok:false,message:'Set a webhook in Discord settings first.'}
  const result=await send(DiscordCore.payload(embed))
  return {ok:result==='Sent',message:result==='Unconfirmed'?'Delivery unconfirmed. Check your channel before trying again.':result}
 }
 return {savedSettings,shareSaved,init:flag=>{if(flag)open()},link,open,delivery,queue,flush,finishNote,retry,marketDigest,marketEnabled,refresh:()=>{},busy:()=>sending.size>0}
})()
