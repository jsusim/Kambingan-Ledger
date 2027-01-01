'use strict'
const OpportunityEngine=(()=>{
 const finite=Number.isFinite
 const money=n=>n.toLocaleString('en-US',{maximumSignificantDigits:5})+' Div'
 const source=s=>String(s||'').replace(/ · \d+ listings?/,'').replace(/ · Cached$/,'')
 // Convert a projected farm into signed per-map contributions. The keys describe
 // the sample, not its value. Never compare a newly quoted drop against zero.
 function inputs(m){
  if(!m?.r?.id||m.r.id==='grand-mirror'||m.noSample||m.missing?.length||
   ![m.hourly,m.cost,m.gross,m.minutes].every(finite)||m.minutes<=0)return
  const parts=new Map()
  let valid=true,caution=!!m.caution
  const add=(key,name,quote,value,suffix='')=>{
   if(!finite(quote)||quote<0||!finite(value))valid=false
   parts.set(JSON.stringify(key),{name,quote,value,suffix})
  }
  function farm(f,scale,prefix){
   const drops=f.itemized?.drops||[]
   for(const x of drops){
    const key=[prefix,'drop',x.type,x.item,x.name,x.source,x.label,x.count,x.maps,x.qty,source(x.provider)]
    if(x.type==='adjust'){add([...key,x.value],'Adjustment',0,0);continue}
    if(x.price==null&&x.value==null){add([...key,'unpriced'],'',0,0);caution=true;continue}
    if(!(x.price>0))valid=false
    const excluded=x.excluded>0
    add(key,prefix+(x.item||x.name),x.price,x.value*scale,excluded?'excluded':'')
   }
   for(const line of f.lines||[]){
    if(!line.enabled)continue
    if(!line.stone&&(![1,10].includes(line.uses)||!(line.unitValue>0)))valid=false
    const key=[prefix,'cost',line.key,line.name,line.count,line.uses,line.manual,line.manual?line.unit:source(line.quote?.source)]
    const label=prefix+line.name+(line.stone?'':' ('+line.uses+'/'+line.uses+')')
    if(line.stone&&!line.manual){
     const attempts=f.attempts||1
     add(key,label,line.unitValue,-line.unitValue*attempts*scale)
     for(const x of f.recipeRows||[])add([prefix,'craft',x.name,x.n,source(x.p?.source)],
      prefix+x.name+' for crafting',x.p?.div,-x.p?.div*x.n*attempts*scale)
    }else add(key,label,line.unitValue,-line.cost*scale)
   }
  }
  farm(m,1,'')
  const bank=m.use&&m.bank
  if(bank&&bank.plan.push)farm(bank.push,bank.plan.push/bank.payouts,'Fog setup · ')
  if(m.use){
   // Remove any already itemized fog-building costs and income from the share.
   const factor=bank?bank.plan.push/bank.payouts:0
   const cost=m.setupCost-(factor?bank.push.cost*factor:0)
   const loot=m.setupLoot-(factor?bank.push.gross*factor:0)
   add('setupCost','Grand Mirror cost per payout map',Math.abs(cost),-cost)
   add('setupLoot','Grand Mirror loot per payout map',Math.abs(loot),loot)
  }
  const shape=f=>[f.kind,f.label,f.source,f.own,f.extra,f.attempts,f.config?.consistent,f.config?.threshold,
   f.itemized?null:f.gross,[...(f.itemized?.unpriced||[])].sort()]
  const basis=JSON.stringify([shape(m),m.minutes,m.use,m.payouts,bank?.plan,bank&&shape(bank.push)])
  return valid?{parts,basis,caution}:null
 }
 function evaluate(before,after,settings={}){
  const min=finite(settings.minDiv)?Math.max(0,settings.minDiv):1
  const percent=finite(settings.minPct)?Math.max(0,settings.minPct):0
  const prev=new Map(before.map(m=>[m?.r?.id,m])),out=[]
  for(const m of after){
   const prior=prev.get(m?.r?.id)
   if(!prior||!m)continue
   const delta=m.hourly-prior.hourly
   if(!finite(delta)||Math.abs(delta)<1e-8||Math.abs(delta)+1e-9<min)continue
   if(settings.direction==='up'&&delta<0||settings.direction==='down'&&delta>0)continue
   const pct=prior.hourly===0?null:delta/Math.abs(prior.hourly)*100
   if(percent&&(pct==null||Math.abs(pct)+1e-9<percent))continue
   const a=inputs(prior),b=inputs(m)
   if(!a||!b||a.basis!==b.basis||a.parts.size!==b.parts.size)continue
   let impact=0,cause='',driver=null,same=true
   for(const [key,item] of b.parts){
    const old=a.parts.get(key)
    if(!old){same=false;break}
    const change=Math.abs(item.value-old.value)
    if(change<=impact||item.quote===old.quote)continue
    impact=change
    const moved=item.quote>old.quote?' rose from ':' fell from '
    const note=old.suffix===item.suffix?'':item.suffix?' (now excluded)':' (now included)'
    driver={name:item.name,from:old.quote,to:item.quote}
    cause=item.name+moved+money(old.quote)+' to '+money(item.quote)+note
   }
   if(!same||!cause)continue
   out.push({id:m.r.id,name:m.r.name,before:prior.hourly,after:m.hourly,delta,pct,cause,driver,caution:a.caution||b.caution})
  }
  return out.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.id.localeCompare(b.id))
 }
 return {evaluate}
})()
