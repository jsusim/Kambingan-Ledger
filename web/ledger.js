'use strict';
const slug=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const id=()=>crypto.randomUUID();
const session=()=>({id:id(),title:'Session 1',frames:[],adjust:0,costs:0,maps:0});
// Share the guide names between the strategy picker and the server-side report.
const STRATEGY_NAMES=Object.freeze({
 rares:'Rare monster maps',
 boxes:'Buried strongboxes',
 abyss:'Abyss & Depths',
 breach:'Breach waves',
 lineage:'Lineage bosses',
 mainland:'Mainland Atlas rush',
 hideouts:'Player hideouts',
 castle:'Castle battles',
 'abyss-mirrors':'Abyss - Fracturing Mirrors',
 'abyss-cleansed':'Cleansed Abyss - Fracturing Orbs',
 'city-catalysts':'City Breach - Catalyst farm',
 'city-catalysts-budget':'City Breach - Budget catalysts',
 'grand-mirror':'Grand Mirror - Fog setup',
 'grand-chain':'Grand Expedition - Runic chains',
 'grand-chests':'Grand Expedition - Currency chests',
 'city-expedition':'200% Deli City - Expedition',
 'city-abyss':'200% Deli City - Abyss',
 'city-mixed':'200% Deli City - Mixed rares',
 'nuke-breach':'Nuke zone - Breach',
 'nuke-breach-juiced':'Nuke zone - Breach triple rolls',
 'nuke-expedition':'Nuke zone - Expedition',
 'nuke-abyss':'Nuke zone - Abyss'
})
function strategyLabel(s){
 return s.strategyName||(Object.hasOwn(STRATEGY_NAMES,s.strategy)?STRATEGY_NAMES[s.strategy]:'')
}
function setRunLabels(s,player,strategy){
 const text=v=>String(v||'').replace(/[\x00-\x1f\x7f]/g,' ').trim()
 const name=text(player),farm=text(strategy)
 delete s.playerName
 delete s.strategy
 delete s.strategyName
 if(name)s.playerName=name
 if(farm){
  const key=Object.keys(STRATEGY_NAMES).find(k=>STRATEGY_NAMES[k].toLowerCase()===farm.toLowerCase())
  if(key)s.strategy=key
  // Keep the displayed label with this session, even if a guide is renamed later.
  s.strategyName=key?STRATEGY_NAMES[key]:farm
 }
 return s
}
const START_RATES={};for(const [name,div] of Object.entries(fallback))START_RATES[slug(name)]={div,name,source:'Reference · Dec 31, 2026'};
const aliases=Object.fromEntries(knownNames.map(n=>[slug(n),n]));
const FEED='https://poe2economy.com/data/v1/conquerors-of-wraeclast/';
function ratesFrom(file,src='Exchange'){
 if(!Array.isArray(file?.items))throw Error('Select a POE 2 Economy prices.json or uniques.json file.')
 let rates=Object.create(null)
 for(const i of file.items){
  const price=Number(i?.divine),raw=String(i?.id||i?.name||'');
  if(!Number.isFinite(price)||price<=0||price>1e10||!raw)continue
  let label=String(i.name||i.displayName||aliases[slug(raw)]||raw.replaceAll('-',' ').replace(/\b[a-z]/g,x=>x.toUpperCase())).slice(0,120)
  const item={name:label,div:price,source:src,thin:!!i.thinMarket,time:i.updatedAt||file.updatedAt||null}
  for(let s of [raw,label,String(i.url||'').split(/[?#]/)[0].split('/').filter(Boolean).pop()]){
   if(s&&slug(s)&&slug(s)!=='divine-orb'&&slug(s)!=='constructor')rates[slug(s)]=item
  }
 }
 if(!Object.keys(rates).length)throw Error('No trade prices found.')
 return rates
}
function price(name,prices,pins){
 let key=slug(name);
 if(key==='divine-orb')return {name,div:1,source:'Base'}
 if(Object.hasOwn(pins,key))return {name,div:pins[key],source:'Override'}
 if(Object.hasOwn(prices,key))return prices[key]
 return {name,div:null,source:'Unpriced'}
}
// Use exactly one market snapshot for the archived ledger, its report and retries.
function closingPrices(run,market,pins,received=true){
 const rows=summarize(run,market.rates,pins).rows
 const snapshot={frozen:Object.fromEntries(rows.map(r=>[slug(r.name),{
  div:r.div,source:r.source,...(r.thin?{thin:true}:{})
 }]))}
 if(Number.isSafeInteger(market.checked)&&market.checked>0&&market.checked<=8640000000000000)snapshot.priceCheckedAt=market.checked
 if(!received||market.stale||!snapshot.priceCheckedAt||rows.some(r=>(r.first||r.last)&&r.source.endsWith(' · Cached')))snapshot.priceFallback=true
 return snapshot
}
// Late screenshots can fill a missing tab in a finished run. A single
// observation inside the existing interval cannot add profit or elapsed time.
function recoverBaseline(s,frame,market,pins){
 const frames=ordered(s)
 if(!frames.length||!s.frozen)return 'This run has no saved finish prices.'
 if(frames.length>=5000)return 'This run has reached the screenshot limit.'
 if(!Number.isSafeInteger(frame.t)||frame.t<frames[0].t||frame.t>frames.at(-1).t)return 'Use a screenshot time within this run.'
 if(frames.some(f=>slug(f.tab)===slug(frame.tab)))return 'This tab is already in the run. No counts were changed.'
 if(frames.some(f=>f.id===frame.id))return 'This screenshot is already in the run.'
 const added={}
 for(const name of Object.keys(frame.q)){
  const k=slug(name)
  if(Object.hasOwn(s.frozen,k))continue
  const {div,source,thin}=price(name,market.rates,pins)
  added[k]={div,source:('Recovery · '+source).slice(0,180),...(thin?{thin:true}:{})}
 }
 s.frozen={...s.frozen,...added}
 s.frames.push({...frame,recovered:true})
 return ''
}
function ordered(s){return [...s.frames].sort((a,b)=>a.t-b.t)}
// Store only deliberate breaks. Never infer idle time from a gap between scans
// or use the current time as an endpoint when recomputing a report.
const PauseIntervals=(()=>{
 const limit=5000
 const time=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000
 function valid(s,archived=false){
  const a=s.pauses
  if(a===undefined)return true
  if(!Array.isArray(a)||a.length>limit)return false
  let previous=0
  for(const [i,pair] of a.entries()){
   if(!Array.isArray(pair)||pair.length!==2)return false
   const [from,to]=pair
   if(!time(from)||from<previous)return false
   if(to===null)return !archived&&i===a.length-1
   if(!time(to)||to<=from)return false
   previous=to
  }
  return true
 }
 function measure(s,frames,ms,rate,profit){
  let pausedMs=0,pauseWarning='',i=0
  if(!valid(s))pauseWarning='Break times need review.'
  else if(ms>0&&s.pauses?.length){
   const first=frames[0].t,last=frames.at(-1).t
   for(const [from,to] of s.pauses){
    const start=Math.max(first,from),end=Math.min(last,to??last)
    if(end<=start)continue
    pausedMs+=end-start
    // Breaks start after the starting instant and run through the ending
    // instant. A scan during a break makes attribution of the gain uncertain.
    while(i<frames.length&&frames[i].t<=start)i++
    if(i<frames.length&&frames[i].t<=end)pauseWarning='A scan was taken during a break.'
   }
   if(pausedMs&&frames.some(f=>f.approx))pauseWarning='Some scan times are approximate.'
  }
  const activeMs=ms-pausedMs
  const activeRate=rate==null||pauseWarning||activeMs<=0?null:profit*3600000/activeMs
  return {pausedMs,activeMs,activeRate,pauseWarning}
 }
 function finish(s){
  if(!valid(s)||!s.pauses)return
  const f=ordered(s),first=f[0]?.t,last=f.at(-1)?.t
  s.pauses=s.pauses.map(([a,b])=>[Math.max(first,a),Math.min(last,b??last)]).filter(([a,b])=>b>a)
  if(!s.pauses.length)delete s.pauses
 }
 return {valid,measure,finish,limit}
})()
// A complete free-layout tab proves both the absence of a new item at the
// previous full scan and the removal of an old one. Expand only the transitions
// in memory. Keep raw frames sparse and untouched for edits and private sync.
function observations(s){
 const frames=ordered(s),tabs=new Map()
 const gridTabs=new Set(frames.filter(f=>f.grid).map(f=>f.tab))
 if(!gridTabs.size)return frames
 return frames.map(f=>{
  if(!gridTabs.has(f.tab))return f
  const key=f.tab
  const a=tabs.get(key)||{held:new Map(),seen:new Set(),full:null}
  tabs.set(key,a)
  const q={...f.q},known=new Set()
  for(const [name,n] of Object.entries(q)){
   const k=slug(name)
   if(a.full&&!a.seen.has(k))a.full[name]=0
   known.add(k);a.seen.add(k)
   if(n)a.held.set(k,name)
   else a.held.delete(k)
  }
  if(f.complete){
   for(const [k,name] of a.held)if(!known.has(k)){
    q[name]=0;known.add(k);a.held.delete(k)
   }
   a.full=q;a.seen=known
  }
  return {...f,q}
 })
}
function summarize(s,prices,pins){
 let inventory=new Map(),f=observations(s),counts=new Map(),untimed=false,last=new Map()
 // First and latest sightings per tab and item. A new slot never counts as a windfall.
 for(let shot of f){
  if(last.get(shot.tab)===shot.t)untimed=true
  last.set(shot.tab,shot.t)
  counts.set(shot.tab,(counts.get(shot.tab)||0)+1)
  for(let [name,num] of Object.entries(shot.q)){
   let key=shot.tab+'\n'+slug(name),r=inventory.get(key)
   if(!r){r={name,tab:shot.tab,first:num,...price(name,prices,pins),n:0};inventory.set(key,r)}
   r.last=num;r.n++;r.t=shot.t
  }
 }
 let rows=[...inventory.values()],missing=0,net=0,wealth=0,raw=0,combined=new Map()
 for(let r of rows){
  r.delta=r.last-r.first;r.value=r.div==null?null:r.div*r.delta
  if(r.div==null){if(r.first||r.last)missing++;continue}
  if(slug(r.name)==='divine-orb')raw+=r.delta
  net+=r.value;wealth+=r.div*r.last
  combined.set(slug(r.name),(combined.get(slug(r.name))||0)+r.value)
 }
 const start=f[0]?.t,end=f.at(-1)?.t,ms=f.length?end-start:0
 const paired=rows.some(x=>x.n>1&&x.div!=null)
 const profit=net+s.adjust-s.costs
 const rate=paired&&!untimed&&ms>0?profit*3600000/ms:null
 return {rows,start,end,ms,missing,net,profit,wealth,raw,paired,untimed,rate,...PauseIntervals.measure(s,f,ms,rate,profit),
 unpaired:rows.filter(r=>r.n<2).length,counts}
}
function assess(old,rows,prices,pins){
 for(let r of rows){
   const n=Number(r.value),p=price(r.name,prices,pins)
   if(!/^[0-9]{1,8}$/.test(String(r.value))||!Number.isSafeInteger(n)||n<0||n>99999999)return 'Unreadable quantity'
   const prev=old?.q?.[r.name]
   if(!r.ok)return 'Uncertain quantity'
   if(prev!=null&&n===prev)continue
   if(p.div==null||p.thin)return 'Check the price'
   
   if(n!==(prev??0)&&(p.div>=JACKPOT_DIV||['mirror-of-kalandra','hinekoras-lock'].includes(slug(r.name))))return 'Verify high-value item'
   if(prev!=null&&(Math.abs(n-prev)*p.div>=100||Math.abs(n-prev)>Math.max(10,prev*.85)))return 'Large change'
 }
 return ''
}
function demoSession(){
 let t=Date.now()-3600000;
 let s=setRunLabels(session(),'Exile_01',STRATEGY_NAMES.boxes);s.title='Example session';s.costs=1.5;s.maps=9;
 for(let [m,d,e,c,b] of [[0,200,540,62,3],[12,201,598,70,3],[24,202,730,82,4],[36,204,795,88,4],[48,205,890,95,5],[60,207,1040,112,5]])s.frames.push({id:id(),t:t+m*60000,tab:'Example currency',q:{'Divine Orb':d,'Exalted Orb':e,'Chaos Orb':c,'Ancient Crisis Fragment':b}})
 return s
}
function csvText(s,r){
 if(!s.frames.length)return 'No snapshots';
 const b=profitBreakdown(s,r)
 const quote=t=>'"'+String(t??'').replace(/"/g,'""').replace(/^[-=+@\t\r]/,"'$&")+'"'
 const line=a=>a.map(x=>typeof x==='number'?x:quote(x)).join(',')
 return [['Session',s.title],['Start UTC',new Date(r.start).toISOString()],['End UTC',new Date(r.end).toISOString()],['Elapsed minutes',r.ms/60000],['Outside costs',s.costs],['Other adjustment',s.adjust],['Estimated net div',r.paired?r.profit:null],['Div/hour',r.rate],
 ...(r.pausedMs||r.pauseWarning?[['Paused minutes',r.pausedMs/60000],['Active minutes',r.activeMs/60000],['Net div/active hour',r.activeRate],['Net div/active hour excluding jackpot gains',b.activeRegularRate],['Active timing note',r.pauseWarning]]:[]),
 ...(s.scanIssues?.length?[["Unresolved scan checks",s.scanIssues.length]]:[]),
 ['Checkpoints',checkpoints(ordered(s)).length],['Raw Divine change',b.raw],['Other currency div',b.currency],['Materials and other div',b.materials],['Jackpot threshold per item in div',b.jackpotDiv],['Jackpot items net div',b.jackpots],
 ['Positive jackpot gains',b.jackpotGains],['Net excluding jackpot gains',b.regular],['Div/hour excluding jackpot gains',b.regularRate],['Raw Divines/hour',b.rawRate],['Unpriced',r.missing],['Maps',s.maps],[],['Tab','Item','Start','Latest','Delta','Div per item','Change in div','Source','Rate timestamp','Thin market'],...r.rows.map(x=>[x.tab,x.name,x.first,x.last,x.delta,x.div,x.value,x.source,x.time,x.thin?'Yes':'']),[],['Checkpoint UTC','Tab','Item','Quantity','Original capture UTC','Approximate time'],...observations(s).flatMap(x=>Object.entries(x.q).map(([k,n])=>[new Date(x.t).toISOString(),x.tab,k,n,x.capturedAt!=null?new Date(x.capturedAt).toISOString():'',x.approx?'Yes':'No']))].map(line).join('\r\n')
}
// Supported PoE 2 exchange overview. A line is in primary units per item.
// Convert via the Divine line only when the market uses a different reference.
function ninjaRates(file,time=null,source='poe.ninja'){
 if(!file?.core?.primary||!Array.isArray(file.lines))throw Error('Missing exchange data')
 const info=new Map([...(file.core.items||[]),...(file.items||[])].map(x=>[String(x.id),x]))
 const isDiv=id=>['divine','divine-orb'].includes(slug(id))||slug(info.get(String(id))?.name||'')==='divine-orb'
 const base=isDiv(file.core.primary)?1:Number(file.lines.find(x=>isDiv(x.id))?.primaryValue)
 if(!Number.isFinite(base)||base<=0)throw Error('No Divine conversion')
 const result=Object.create(null)
 for(let line of file.lines){
  if(isDiv(line.id))continue
  const meta=info.get(String(line.id)),name=String(meta?.name||line.name||aliases[slug(line.id)]||'').trim()
  if(!name||name.length>160)continue
  let div=Number(line.primaryValue)/base
  if(!(div>0&&div<=1e10))continue
  const volume=line.volumePrimaryValue==null?null:Number(line.volumePrimaryValue)/base
  let row={name,div,time,source,volume,thin:volume!=null&&volume<5}
  for(const raw of [name,meta?.detailsId]){
   let key=slug(raw||'');if(key&&!['constructor','prototype','divine-orb'].includes(key))result[key]=row
  }
 }
 if(!Object.keys(result).length)throw Error('No prices')
 return result
}

function snapshots(s,rates,pin){
 let holdings=new Map(),lastTabs=new Map(),total=0,gain=0,points=[],comparable=false,untimed=false
 for(let f of observations(s)){
  let interval=0,paired=0,miss=0,prev=lastTabs.get(f.tab),changed=0
  for(let [name,n] of Object.entries(f.q)){
   const key=f.tab+'\n'+slug(name),v=price(name,rates,pin).div,old=holdings.get(key)
   if(v==null&&(n||old))miss++
   if(old!=null){if(v!=null)comparable=true;gain+=(n-old)*(v??0);changed+=Number(n!==old)}
   total+=(n-(old??0))*(v??0)
   const prior=prev?.items.get(slug(name))
   if(prior!=null&&v!=null){interval+=(n-prior)*v;paired++}
   holdings.set(key,n)
  }
  const ms=prev?f.t-prev.t:0
  lastTabs.set(f.tab,{t:f.t,items:new Map(Object.entries(f.q).map(([k,v])=>[slug(k),v]))})
  if(prev&&prev.t===f.t)untimed=true
  const runMs=points.length?f.t-points[0].t:0
  points.push({...f,wealth:total,gain,runMs,pace:runMs&&comparable&&!untimed?gain*3600000/runMs:null,changed,miss,paired,interval:paired?interval:null,rate:paired&&ms>0?interval*3600000/ms:null,ms})
 }
 return points
}

// A jackpot depends on the unit price. Net transfers before removing positive gains.
const JACKPOT_DIV=5
const baseCurrency=new Set('orb-of-transmutation orb-of-augmentation regal-orb exalted-orb chaos-orb orb-of-alchemy vaal-orb orb-of-annulment orb-of-chance fracturing-orb jewellers-orb artificers-orb arcanists-etcher armourers-scrap blacksmiths-whetstone glassblowers-bauble gemcutters-prism scroll-of-wisdom transmutation-shard regal-shard chance-shard artificers-shard'.split(' '))
function profitBreakdown(s,r,threshold=JACKPOT_DIV){
 const totals={raw:0,currency:0,materials:0,jackpots:0,jackpotGains:0,increases:0,decreases:0}
 const all=new Map()
 for(const row of r.rows){
  if(row.value==null||row.n<2||!row.delta)continue
  const key=slug(row.name), group=key==='divine-orb'?'raw':
   row.div>=threshold?'jackpots':
   baseCurrency.has(key.replace(/^(lesser|greater|perfect)-/,''))?'currency':'materials'
  const item=all.get(key)||{name:row.name,delta:0,value:0,group}
  item.delta+=row.delta;item.value+=row.value
  all.set(key,item)
 }
 const items=[...all.values()].filter(a=>a.delta||Math.abs(a.value)>1e-9).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value))
 for(const x of items){
  totals[x.group]+=x.value
  totals[x.value>0?'increases':'decreases']+=x.value
  if(x.group==='jackpots'&&x.value>0)totals.jackpotGains+=x.value
 }
 const regular=r.paired?r.profit-totals.jackpotGains:null
 const perHour=v=>r.rate==null?null:v*3600000/r.ms
 return {...totals,jackpotDiv:threshold,items,regular,regularRate:perHour(regular),rawRate:perHour(totals.raw),
  activeRegularRate:r.activeRate==null?null:regular*3600000/r.activeMs}
}
// Common timestamps are one checkpoint, including older multi-tab uploads from chat.
// Repeated captures of the same tab must stay separate even if their time is unknown.
function checkpoints(points){
 const groups=[]
 let seen=new Set()
 for(const p of points){
  if(!groups.length||groups.at(-1)[0].t!==p.t||seen.has(p.tab)){
   groups.push([]);seen=new Set()
  }
  groups.at(-1).push(p);seen.add(p.tab)
 }
 return groups.map(members=>{
  const last=members.at(-1)
  if(members.length===1)return {...last,members}
  const sum=k=>members.reduce((v,p)=>v+(p[k]||0),0)
  const pairs=members.filter(p=>p.paired),mixed=pairs.some(p=>p.ms!==pairs[0].ms)
  const ms=mixed?null:pairs[0]?.ms||0,interval=pairs.length?sum('interval'):null
  return {...last,members,tab:members.length+' tabs',approx:members.some(p=>p.approx),via:'Batch',
    paired:sum('paired'),miss:sum('miss'),changed:sum('changed'),interval,ms,mixed,rate:ms>0?interval*3600000/ms:null}
 })
}
