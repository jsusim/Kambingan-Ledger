'use strict'
const DiscordCore=(()=>{
 const fmt=(n,d=2)=>!Number.isFinite(n)?'—':n.toLocaleString('en-US',{maximumFractionDigits:d})
 const sign=(n,d=2)=>(n>0?'+':'')+fmt(n,d)
 function elapsed(ms){
  const n=Math.floor(ms/1000)
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')
 }
 // Accept only the incoming webhook formats copied from Discord. Never follow redirects.
 function endpoint(url){
  const m=/^https:\/\/discord\.com\/api\/(?:v10\/)?webhooks\/([1-9]\d{14,19})\/([A-Za-z0-9_-]{30,250})\/?(?:\?wait=true)?$/.exec(String(url||'').trim())
  return m?'https://discord.com/api/v10/webhooks/'+m[1]+'/'+m[2]+'?wait=true':null
 }
 // Keep the copyable version safe to paste in Discord too.
 function clean(t){
  return String(t||'').replace(/(?:https?:\/\/|discord\.com\/api\/)\S+/gi,'[link removed]')
   .replace(/[^\p{L}\p{N}\p{M} '’()+,_&%\/\-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,72)
 }
 // Build only the native Discord embed. Preview, copy and delivery all
 // consume this same model, including optional fields and sample labels.
 const colors={profit:0x4ed6a3,loss:0xf47779,neutral:0x92a3bc,test:0x9087ff,example:0xeab66c}
 function card(s,r,kind='session',options={}){
  const sample=kind==='test'||kind==='example'
  const state=sample?kind:!r.paired||!r.profit?'neutral':r.profit<0?'loss':'profit'
  const report=kind==='test'?'Test report':kind==='example'?'Example report':'Farming report'
  const author={name:'◈  Kambingan Ledger  ·  '+report}
  const fields=[],notes=[],description=[]
  const bold=v=>'**'+v+'**'
  const value=n=>sign(n||0,Math.abs(n)<0.01?4:2)
  const entry=(name,n)=>name+'  '+bold(value(n))
  const field=(name,lines,inline=false)=>fields.push({name,value:lines.join('\n'),inline})
  // Only use the run's chosen alias. Never derive it from sign-in or build data.
  const player=clean(s.playerName),strategy=clean(strategyLabel(s))
  const label=v=>bold(v.replaceAll('_','\\_'))
  if(player&&options.player!==false)description.push('Player  '+label(player))
  if(strategy&&options.strategy!==false)description.push('Strategy  '+label(strategy))
  const titleName=options.title&&clean(s.title)
  if(titleName&&titleName!==strategy&&titleName!==player)description.push(label(titleName))
  let title='Opening balance'
  if(r.paired){
   const b=profitBreakdown(s,r)
   title=value(r.profit)+' div net  ·  '+(Number.isFinite(r.rate)?value(r.rate)+' div/h':'Rate unavailable')
   const timing=[!r.untimed&&r.ms>0?elapsed(r.ms)+' elapsed':'Timing unavailable']
   if(r.pausedMs&&!r.untimed)timing.push(elapsed(r.pausedMs)+' paused',elapsed(r.activeMs)+' active')
   if(s.maps>0)timing.push(fmt(s.maps,0)+(s.maps===1?' map':' maps'),fmt(r.profit/s.maps)+' div/map')
   description.push(timing.join('  ·  '))
   field('Stash changes · div',[
    entry('Raw Divines',b.raw),entry('Other currency',b.currency),
    entry('Materials & other',b.materials),entry('Jackpot items (≥ '+b.jackpotDiv+' div each)',b.jackpots)
   ],true)
   field('Profit breakdown · div',[
    entry('Stash change',r.net),entry('Outside costs',-s.costs),
    entry('Adjustment',s.adjust),entry('Net profit',r.profit)
   ],true)
   if(b.jackpotGains>0){
    field('Without jackpot gains',[bold(value(b.regular)+' div net')+(b.regularRate!=null?'  ·  '+bold(value(b.regularRate)+' div/h'):'')])
   }
   if(r.pausedMs&&r.activeRate!=null){
    const active=[bold(value(r.activeRate)+' div/active hour')]
    if(b.jackpotGains>0)active.push(value(b.activeRegularRate)+' without jackpot gains')
    field('Active net return',active)
   }else if(r.pauseWarning)notes.push('Active rate unavailable')
   if(options.items){
    const gains=b.items.filter(x=>x.value>0&&x.delta>0).sort((a,b)=>b.value-a.value).slice(0,3)
    if(gains.length)field('Top gains',gains.map(x=>'• '+(clean(x.name)||'Item')+' × '+fmt(x.delta,0)+'  ·  '+bold(sign(x.value,3)+' div')))
   }
   if(r.rows.some(x=>x.n===1&&x.last))notes.push('Some stacks have one scan')
   if(r.rows.some(x=>x.delta&&(x.thin||x.source?.startsWith('Reference'))))notes.push('Thin or reference prices')
  }else description.push('Baseline only. Scan the same tab again to measure profit.')
  if(options.wealth)field('Tracked wealth',[bold(fmt(r.wealth)+' div')])
  if(r.missing)notes.push(fmt(r.missing,0)+' unpriced '+(r.missing===1?'item':'items')+' excluded')
  const warnings=typeof ScanReview==='undefined'?0:ScanReview.count(s)
  if(warnings>0)notes.push(fmt(warnings,0)+' unresolved scan warning'+(warnings===1?'':'s'))
  if(s.frames.some(f=>f.approx))notes.push('Approximate times')
  if(s.priceFallback)notes.push('Saved or fallback prices')
  else if(s.frozen&&s.priceCheckedAt)notes.push('Currency checked '+new Date(s.priceCheckedAt).toISOString().slice(0,16).replace('T',' ')+' UTC')
  const footer={text:sample?'PoE 2  ·  Sample data only':['PoE 2','Estimated values',...notes].join('  ·  ')}
  return {color:colors[state],author,title,description:description.join('\n'),fields,footer}
 }
 function text(card){
  const {author,title,description,fields,footer}=card
  return [author.name,title,description,...fields.map(f=>f.name+'\n'+f.value),footer.text].join('\n').replaceAll('**','').replaceAll('\\_','_')
 }
 function format(s,r,example=false,options={}){
  return text(card(s,r,example?'example':'session',options))
 }
 function payload(embed){
  if(!embed?.title||!embed.author?.name||!Array.isArray(embed.fields)||!embed.footer?.text)return null
  const {title,description,fields,author,footer}=embed
  if(title.length>256||author.name.length>256||description.length>4096||footer.text.length>2048||fields.length>25)return null
  if(fields.some(f=>!f.name||!f.value||f.name.length>256||f.value.length>1024))return null
  const length=title.length+description.length+author.name.length+footer.text.length+fields.reduce((n,f)=>n+f.name.length+f.value.length,0)
  return length<=6000?{embeds:[embed],allowed_mentions:{parse:[]}}:null
 }
 function testReport(options={}){
  const example=demoSession()
  return card(example,summarize(example,START_RATES,{}),'test',options)
 }
 return {endpoint,card,text,format,payload,testReport}
})()
