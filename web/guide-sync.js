'use strict'
// The native host supplies one bounded, public JSON resource. It cannot select
// a route, a URL, a price, an executable action, or fields in the player's data.
const GuideSync=(()=>{
 const bundled=BUNDLED_GUIDE,key='guide-pack-v1',limit=65536
 const ids=[...ROUTES,...SPECIAL_ROUTES].map(r=>r.id)
 const columns=['goal','prep','targets','priority','fallback','check','atlas']
 const sources=['city','hive','abyss']
 const exact=(x,fields)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&
  Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k))
 const plain=s=>typeof s==='string'&&s.length>=5&&s.length<=512&&s.trim()===s&&
  /^[\p{L}\p{N}\p{M} .,?!%+–—’'“”"()&×·\/-]+$/u.test(s)&&!/(?:\/\/|\p{L}\.\p{L}{2,}|\bT\s*(?!1[56]s?\b)\d|\btier\s+(?!1[56]\b)\d+\s+(?:maps?|waystones?)\b)/iu.test(s)
 function validate(pack){
  if(!exact(pack,['schema','patch','league','revision','date','routes','samples'])||
     pack.schema!==1||pack.patch!=='1.0'||pack.league!=='Conquerors of Wraeclast'||
     !Number.isSafeInteger(pack.revision)||pack.revision<1||pack.revision>999999||
     typeof pack.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(pack.date)||
     !exact(pack.routes,ids)||!exact(pack.samples,sources))return false
  const day=Date.parse(pack.date+'T00:00:00Z')
  if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==pack.date||
     day>Math.max(Date.parse(bundled.date),Date.now()+8*3600000))return false
  for(const id of ids){
   const notes=pack.routes[id]
   if(!exact(notes,columns)||!columns.every(c=>plain(notes[c])))return false
  }
  for(const id of sources){
   const test=pack.samples[id]
   if(!exact(test,id==='hive'?['maps','loot','bosses']:['maps','loot'])||
      !CommunitySamples.validate(id,test))return false
  }
  return new TextEncoder().encode(JSON.stringify(pack)).length<=limit
 }
 // Validate the saved copy again at launch. A cached document should never
 // prevent the app from starting after an interrupted update or a new release.
 let current=bundled,pending=null
 try{
  const saved=get(key,null)
  if(validate(saved)&&saved.revision>bundled.revision&&saved.date>=bundled.date)current=saved
 }catch{}
 const blocked=()=>typeof Community!=='undefined'&&!!Community.status?.().blocked
 const active=()=>blocked()?bundled:current
 function status(){
  const pack=active()
  return {revision:pack.revision,date:pack.date,bundled:bundled.revision,source:pack===bundled?'Bundled':'Saved',
   patch:pack.patch,count:ids.length,blocked:blocked()}
 }
 function notes(id){return active().routes[id]}
 // The Community scraper still provides newer observed counts. Keep reviewed
 // corrections separate from the fixed basket used for market movement alerts.
 function sample(id,base=bundled.samples[id]){
  const pack=active(),test=pack.samples[id]
  if(!test||!base)return null
  for(const group of ['loot','bosses']){
   const rows=base[group]
   if(rows&&Object.keys(rows).some(k=>rows[k]!==test[group][k]))return test
  }
  return test.maps!==base.maps?test:null
 }
 const result=(ok,message,changed=false)=>({ok,changed,message,...status()})
 async function check(){
  const paused=()=>result(false,'Guide updates are paused for this game patch.')
  if(blocked())return paused()
  let text
  try{
   const response=await desktopRequest('/updates/guides')
   if(!response.ok)throw Error()
   text=await response.text()
  }catch{return result(false,'Guide check unavailable. Your current guides are still available offline.')}
  let pack
  try{
   if(text.length>limit||new TextEncoder().encode(text).length>limit)throw Error()
   pack=JSON.parse(text)
   if(!validate(pack))throw Error()
  }catch{return result(false,'This guide file is incompatible or incomplete. Kept your current guides.')}
  if(blocked())return paused()
  if(pack.revision<current.revision||pack.date<current.date)return result(false,'An older guide was skipped.')
  if(pack.revision===current.revision)return result(true,'Guides are up to date.')
  try{
   if(!put(key,pack))throw Error()
  }catch{return result(false,'Could not save the guide update. Kept your current guides.')}
  current=pack
  if(typeof StrategyUI!=='undefined'){
   StrategyUI.invalidate()
   if(typeof page!=='undefined'&&page==='strategies')StrategyUI.display(true)
  }
  return result(true,'Updated all '+ids.length+' strategy guides to revision '+current.revision+'.',true)
 }
 function refresh(){
  return pending??=check().catch(()=>result(false,'Could not complete the guide check.')).finally(()=>{pending=null})
 }
 return {status,notes,sample,refresh,validate}
})()
