'use strict'
const DiscordReport=(()=>{
 const {endpoint,format}=DiscordCore
 const invalid='Use the full discord.com webhook URL from a text channel, without extra parameters.'
 const uncertain='Delivery unconfirmed. Check the channel before trying again or copy the report.'
 async function send(url,embed){
  const target=endpoint(url)
  if(!target)return {ok:false,message:invalid}
  const payload=DiscordCore.payload(embed)
  if(!payload)return {ok:false,message:'This report is too long for Discord. Try hiding optional details.'}
  try{
   const response=await desktopPost('/once',target+'\n'+JSON.stringify(payload))
   if(response.status===429){
    const delay=Number(response.headers?.get('retry-after')||(await response.json().catch(()=>({}))).retry_after)
    return {ok:false,message:'Discord is rate limiting requests. '+(delay>0&&isFinite(delay)?'Wait '+Math.ceil(delay)+' seconds before sending again.':'Try again later.')}
   }
   if([401,403,404].includes(response.status))return {ok:false,message:'Discord rejected this webhook. Check its permissions or create a new one.'}
   if(response.status===400)return {ok:false,message:'Discord rejected the report. Use a webhook for a regular text channel.'}
   if(response.ok&&(await response.json()).id)return {ok:true,message:'Report sent to Discord.'}
  }catch{/* Never expose the URL or the request error. */}
  return {ok:false,message:uncertain}
 }
 // Only render the two formatting features we generate. Escape all labels
 // before translating the fixed bold markup to HTML.
 function preview(embed){
  const rich=v=>esc(v).replaceAll('\\_','_').replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replaceAll('\n','<br>')
  const color=Number(embed.color).toString(16).padStart(6,'0')
  return `<article class="discordCard" style="--edge:#${color}">
   <div class="cardBrand">${esc(embed.author.name)}</div>
   <div class="cardResult">${esc(embed.title)}</div>
   <div class="cardDescription">${rich(embed.description)}</div>
   ${embed.fields.length?`<div class="cardFields">${embed.fields.map(f=>`<div class="${f.inline?'compactField':'fullField'}"><div class="cardLabel">${esc(f.name)}</div>${rich(f.value)}</div>`).join('')}</div>`:''}
   <div class="cardFooter">${esc(embed.footer.text)}</div>
  </article>`
 }
 function open(s,r,example=false){
  const settings=!example&&AutoPost.savedSettings()
  show('Share to Discord',
   (settings?'<label>Destination<select id="drDestination"><option value="saved">Saved Discord webhook</option><option value="personal">One-time personal webhook</option></select></label>':'')+
   runFields('dr','For this message only. Clear a field to hide it. Changes here won’t affect your saved session.')+
   '<div class="hl"><div><label class="inline"><input type="checkbox" id="drTitle">Session title</label></div>'+
   (r.paired?'<div><label class="inline"><input type="checkbox" id="drItems">Top gains</label></div>':'')+
   '<div><label class="inline"><input type="checkbox" id="drWealth">Tracked wealth</label></div></div>'+
   '<div class="padtop discordPreview" id="drPreview" aria-label="Discord card preview"></div><textarea id="drPlain" aria-label="Plain text report" rows="5" readonly hidden></textarea>'+
   (settings?'<div class="notice" id="drAudience">Everyone with access to your saved Discord channel can see the report above. Check the preview before sending.</div>':'')+
   '<div id="drPersonal"'+(settings?' hidden':'')+'><label class="padtop">Discord webhook URL (optional)<input type="password" id="drHook" autocomplete="off" spellcheck="false" placeholder="https://discord.com/api/webhooks/…" aria-describedby="drHint"></label>'+
   '<div id="drHint" class="small">Copy it from Server Settings → Integrations → Webhooks. Keep it secret. This field sends once and does not save the URL.</div></div>'+
   (example?'':'<div class="padtop"><button class="link" data-action="discordSettings" id="openAuto">Manage automatic reports</button></div>')+
   '<div id="drStatus" class="small padtop" role="status" aria-live="polite"></div>'+
   '<div class="btnrow"><button type="button" id="drCopy">Copy report</button><button type="button" class="primary" id="drSend" disabled>Send to Discord</button></div>',
   false,()=>{hook.value=''})
  const hook=$('drHook'),view=$('drPreview'),plain=$('drPlain'),post=$('drSend'),copy=$('drCopy'),status=$('drStatus')
  const title=$('drTitle'),items=$('drItems'),wealth=$('drWealth')
  const destination=settings?$('drDestination'):null
  const choices=[title,items,wealth].filter(Boolean)
  const manage=example?null:$('openAuto')
  if(manage)manage.onclick=()=>{hook.value=''}
  let sending=false,savedSent=false,saved=false,labels,report,options,embed
  function chooseDestination(){
   // Never carry a one-time URL or personal report details into a saved-channel post.
   saved=!!settings&&destination.value==='saved'
   hook.value=''
   hook.disabled=saved
   $('drPersonal').hidden=saved
   if(destination)$('drAudience').hidden=!saved
   const defaults=saved?settings.options||{}:{}
   labels=bindRunFields('dr',saved?{
    playerName:defaults.player===true?s.playerName:'',
    strategy:defaults.strategy===true?s.strategy:'',
    strategyName:defaults.strategy===true?s.strategyName:''
   }:s)
   title.checked=defaults.title===true
   if(items)items.checked=defaults.items===true
   wealth.checked=defaults.wealth===true
   for(const input of labels.inputs)input.oninput=update
   update()
  }
  function update(){
   report=labels.apply({...s})
   options={player:!!report.playerName,strategy:!!(report.strategyName||report.strategy),title:title.checked,items:!!items?.checked,wealth:wealth.checked}
   embed=DiscordCore.card(report,r,example?'example':'session',options)
   view.innerHTML=preview(embed)
   plain.value=DiscordCore.text(embed)
   const hasLink=saved&&labels.inputs.some(input=>/https?:\/\/|discord\.com\/api\//i.test(input.value))
   post.textContent=saved?(savedSent?'Report sent':'Send to saved channel'):'Send to Discord'
   post.disabled=sending||(saved?savedSent||hasLink:!endpoint(hook.value))
   status.textContent=hasLink?'Remove links from the player name and strategy before sharing.':!saved&&hook.value&&post.disabled?invalid:''
  }
  if(destination){destination.value='saved';destination.onchange=chooseDestination}
  chooseDestination()
  for(const box of choices)box.onchange=update
  hook.oninput=update
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(plain.value);status.textContent='Report copied.'}
   catch{plain.hidden=false;plain.focus();plain.select();status.textContent='Report selected. Use your device’s Copy command.'}
  }
  post.onclick=async event=>{
   if(sending||post.disabled||event?.detail>1||(!saved&&!endpoint(hook.value)))return
   sending=true
   const controls=[destination,manage,copy,...choices,...labels.inputs].filter(Boolean)
   for(const el of [hook,post,...controls])el.disabled=true
   status.textContent=saved?'Sending to saved channel…':'Sending to Discord…'
   let result
   try{
    result=saved?await AutoPost.shareSaved(embed):await send(hook.value,embed)
   }catch{result={ok:false,message:uncertain}}
   sending=false
   if($('drSend')!==post)return
   if(saved&&result.ok)savedSent=true
   if(result.ok)hook.value=''
   for(const el of controls)el.disabled=false
   hook.disabled=saved
   update()
   status.textContent=result.message
  }
 }
 return {open,format,send,endpoint,preview}
})()
