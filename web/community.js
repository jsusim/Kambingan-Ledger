'use strict'
const Community=(()=>{
 const D=CommunityData,validTime=n=>Number.isSafeInteger(n)&&n>0&&n<=Date.now()+300000
 const empty=()=>({schema:1,attempt:0,sets:{},errors:{},changes:[]})
 let cache=empty(),scheduler=null,working=false,notice='',fault='',pending=false,version=0,links={},ack=0
 let nextPoll=0,loaded=false
 function load(raw){
  const doc=empty()
  if(raw?.schema!==1||!validTime(raw.attempt))return doc
  doc.attempt=raw.attempt
  for(const key of D.keys){
   const row=raw.sets?.[key]
   let valid
   try{valid=validTime(row?.at)&&D.clean(key,row)}catch{}
   if(valid)doc.sets[key]={at:row.at,...valid}
   if(!valid||row.at!==raw.attempt)doc.errors[key]=raw.errors?.[key]==='format'?'format':'network'
  }
  if(Array.isArray(raw.changes))doc.changes=raw.changes.filter(c=>c&&D.keys.includes(c.key)&&validTime(c.at)&&typeof c.text==='string'&&c.text.length<=310).slice(0,36)
  return doc
 }
 function mismatch(doc){
  const v=doc.sets.patch?.items[0]?.title
  return !!v&&!/^1\.0\./.test(v)
 }
 function changes(key,a,b){
  if(!a)return b.sample?'First match · '+b.sample.maps+' maps':key==='patch'?b.items[0].title:'First check · '+b.items.length+' guide'+(b.items.length===1?'':'s')
  if(b.sample){
   const diff=[]
   if(a.sample?.maps!==b.sample.maps)diff.push(a.sample?.maps+' → '+b.sample.maps+' maps')
   for(const group of ['loot','bosses'])for(const [name,n] of Object.entries(b.sample[group]||{})){
    const prev=a.sample?.[group]?.[name]
    if(prev!==n)diff.push(name+' '+(prev??'–')+' → '+n)
   }
   if(diff.length)return diff.slice(0,3).join(' · ')+(diff.length>3?' and '+(diff.length-3)+' more':'')
  }
  const id=x=>x.url+'|'+x.title
  const old=new Map(a.items.map(x=>[id(x),x]))
  const diffs=b.items.filter(x=>{
   const prev=old.get(id(x))
   return !prev||prev.date!==x.date||prev.note!==x.note||JSON.stringify(prev.stone)!==JSON.stringify(x.stone)
  })
  if(!diffs.length)return ''
  const x=diffs[0]
  if(x.stone)return x.title+' · '+x.note
  return (old.has(id(x))?'Revised':'Added')+' · '+x.title+(diffs.length>1?' and '+(diffs.length-1)+' more':'')
 }
 function merge(prev,stamp,results){
  const next={...empty(),attempt:stamp,sets:{...prev.sets}},updates=[]
  for(const key of D.keys){
   const r=results[key],before=prev.sets[key]
   if(!r?.items){next.errors[key]=r==='format'?'format':'network';continue}
   // If a detail page drops a previously validated target, retain that page's prior complete record.
   if(before?.items.some(x=>x.stone)&&!r.items.some(x=>x.stone)){next.errors[key]='format';continue}
   const text=changes(key,before,r)
   if(text)updates.push({key,at:stamp,text:text.slice(0,310)})
   next.sets[key]={...r,at:stamp}
  }
  next.changes=[...updates,...prev.changes].slice(0,36)
  return next
 }
 function all(doc=cache){return D.keys.flatMap(k=>doc.sets[k]?.items||[])}
 function sample(key){return !mismatch(cache)&&D.mapped[key]?cache.sets[key]?.sample||null:null}
 function refreshed(doc=cache){return D.keys.filter(k=>doc.sets[k]?.at===doc.attempt)}
 // Construct endgame trade filters locally. External pages provide only
 // validated numbers. The destination, rarity, corruption and slots are fixed.
 async function trade(stone,mods,corrupt,plus,monster){
  const {tier,effectiveness,itemRarity}=stone
  const map={map_tier:{min:tier,max:tier},map_magic_monsters:{min:effectiveness}}
  if(itemRarity)map.map_iir={min:itemRarity}
  if(monster)map.map_rare_monsters={min:30}
  const filters={type_filters:{filters:{category:{option:'map.waystone'},rarity:{option:'rare'}}},map_filters:{filters:map}}
  if(corrupt)filters.misc_filters={filters:{corrupted:{option:'true'}}}
  const q={status:{option:'securable'},filters,stats:[{type:'and',filters:[{id:'pseudo.pseudo_number_of_affix_mods',value:plus?{min:mods}:{min:mods,max:mods},disabled:false}]}]}
  const compressed=new Blob([JSON.stringify(q)]).stream().pipeThrough(new CompressionStream('gzip'))
  const suffix=btoa(String.fromCharCode(...new Uint8Array(await new Response(compressed).arrayBuffer()))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  const parts=['T'+tier,'rare',...(corrupt?['corrupted']:[]),mods+(plus?'+':'')+' mods',effectiveness+'%+ effectiveness']
  if(itemRarity)parts.push(itemRarity+'%+ item rarity')
  if(monster)parts.push('30%+ monster rarity')
  return {summary:parts.join(' · '),target:'https://pathofexile2.com/trade/search/poe2/Conquerors%20of%20Wraeclast/'+suffix}
 }
 async function presets(doc){
  const dest={}
  if(mismatch(doc))return dest
  async function bind(id,role,item,mods,corrupted=false,plus=false,monster=false){
   if(!item?.stone||item.stone.tier!==15)return
   const result=await trade(item.stone,mods,corrupted,plus,monster)
   dest[id+role]={...result,source:item.key,stamp:doc.sets[item.key].at,value:item.stone}
  }
  const set=doc.sets
  const loose=set.tw?.items.find(x=>x.title.includes('Relaxed'))
  const strict=set.tw?.items.find(x=>x.title.includes('Strict'))
  if(loose&&strict&&strict.stone.itemRarity>=loose.stone.itemRarity){
   await bind('abyss','',loose,6)
   await bind('abyss','Alt',strict,6)
  }
  await bind('city-expedition','',set.city?.items[0],6,true,true)
  for(const id of D.nukeIDs){
   const stone=set.nuke?.items[0]
   await bind(id,'',stone,id==='nuke-expedition'?6:8,true)
   await bind(id,'Alt',stone,6)
   if(id==='nuke-abyss')await bind(id,'Rare',stone,8,true,false,true)
  }
  return dest
 }
 const preset=(id,role='')=>{
  const orig=STONE_PRESETS[role==='Rare'?'overrunBoth':(role==='Alt'?STONE_ALTERNATES:STONE_BY_GUIDE)[id]]
  return links[id+role]?{...orig,...links[id+role]}:orig
 }
 function revise(r,notes){
  const live=links[r.id],alt=links[r.id+'Alt']
  if(!live)return {r,notes}
  const {itemRarity,effectiveness}=live.value
  const stone=r.stone.replace(/\d+%\+ effectiveness/,effectiveness+'%+ effectiveness')
  let targets=notes.targets.replace(/40%\+ monster effectiveness/g,effectiveness+'%+ monster effectiveness')
  let rolls=r.rolls
  if(r.id==='abyss'){
   targets=notes.targets.replace('25%+ item rarity',itemRarity+'%+ item rarity')
   rolls='Use '+effectiveness+'% effectiveness and '+itemRarity+'% item rarity. For the stricter search, compare '+alt.value.effectiveness+'% effectiveness and '+alt.value.itemRarity+'% item rarity. Test your pace before paying more.'
  }
  return {r:{...r,stone,rolls},notes:{...notes,targets}}
 }
 function updateUI(){
  version++
  StrategyUI.invalidate()
  if(page==='strategies')StrategyUI.display(true)
 }
 const status=()=>({cache,scheduler,notice,fault,blocked:mismatch(cache),pending,version})
 async function apply(doc){
  try{links=await presets(doc)}
  catch{links={};notice='The updated waystone links could not be built. Using the bundled search filters.'}
  cache=doc
 }
 async function post(body){return desktopPost('/community',body)}
 async function consume(state){
  const batch=state.batch
  if(!validTime(batch)||state.running||batch===ack)return false
  if(cache.attempt!==batch){
   const rows={}
   for(const key of D.keys){
    if(!state.ok.includes(key))continue
    const res=await desktopRequest('/community/'+key+'?batch='+batch)
    if(!res.ok)throw Error()
    try{rows[key]=D.parse(key,await res.text())||'format'}catch{rows[key]='format'}
   }
   const doc=merge(cache,batch,rows)
   const saved=await desktopPost('/guides',JSON.stringify(doc))
   if(!saved.ok)throw Error()
   notice=''
   await apply(doc)
  }
  const result=await post((refreshed().length?'done:':'retry:')+batch)
  if(!result.ok)throw Error()
  ack=batch
  return true
 }
 async function poll(force=false){
  if(working||(!force&&Date.now()<nextPoll))return
  working=true
  let changed=false
  try{
   if(!loaded){
    await apply(load(await readStore('/guides')))
    loaded=changed=true
   }
   let state=await readStore('/community')
   if(!state||!Array.isArray(state.ok)||![0,12,24].includes(state.hours))throw Error()
   changed=changed||!!fault||JSON.stringify(state)!==JSON.stringify(scheduler)
   fault=''
   if(await consume(state)){
    changed=true
    state=await readStore('/community')
   }
   scheduler=state
  }catch{
   const msg='The local updater could not finish. Last saved guides are still available. Reopen Ledger from the tray if this continues.'
   if(fault!==msg)changed=true
   fault=msg
  }finally{
   working=false
   nextPoll=Date.now()+(scheduler?.running?2200:30000)
   if(changed)updateUI()
  }
 }
 async function action(value){
  if(pending||!['0','12','24','now'].includes(value))return
  pending=true
  try{
   notice=''
   const r=await post(value)
   if(!r.ok){
    if(r.status===409)notice='A check is already in progress.'
    else if(r.status===429)notice='Please wait five minutes between checks.'
    else throw Error()
   }else if(value!=='now')notice=value==='0'?'Automatic checks paused. Saved guides remain available.':'Automatic checks set to every '+value+' hours.'
  }catch{notice='Could not save the update setting. Check that Ledger is running.'}
  finally{pending=false;await poll(true);updateUI()}
 }
 function init(){
  poll(true)
  setInterval(()=>poll(),2500)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll(true)})
 }
 return {init,poll,action,all,sample,refreshed,preset,revise,status,load,merge,presets}
})()
