'use strict'
const DryEngine=(()=>{
 const trials=10000
 const positive=n=>Number.isFinite(n)&&n>0
 // Deterministic 32-bit stream for repeatable comparisons as market prices change.
 function randomFor(seed){
  let state=2166136261
  for(const c of String(seed))state=Math.imul(state^c.codePointAt(0),16777619)
  return ()=>{
   state=(state+0x6d2b79f5)|0
   let x=state
   x=Math.imul(x^(x>>>15),x|1)
   x^=x+Math.imul(x^(x>>>7),x|61)
   return ((x^(x>>>14))>>>0)/4294967296
  }
 }
 // Sum independent per-map Poisson counts by drawing one batch count for
 // each item. Build probabilities outward from the mode to avoid underflow
 // at large means. The omitted tails each have probability below exp(-40).
 function addDrop(profit,mean,price,random){
  const mode=Math.floor(mean),width=Math.ceil(80+10*Math.sqrt(mean))
  const low=Math.max(0,mode-width),mid=mode-low
  const cdf=new Float64Array(mid+width+2)
  cdf[mid]=1
  for(let i=mid;i>0;i--)cdf[i-1]=cdf[i]*(low+i)/mean
  for(let i=mid+1;i<cdf.length;i++)cdf[i]=cdf[i-1]*mean/(low+i)
  for(let i=1;i<cdf.length;i++)cdf[i]+=cdf[i-1]
  const total=cdf[cdf.length-1]
  for(let i=0;i<trials;i++){
   const draw=random()*total
   let l=0,h=cdf.length-1
   while(l<h){
    const k=(l+h)>>>1
    if(draw<cdf[k])h=k
    else l=k+1
   }
   profit[i]+=(low+l)*price
  }
 }
 function simulate({maps,base,minutes,drops,seed=21}={}){
  if(![10,25,50,100].includes(maps)||!positive(minutes)||minutes>1e9||!Number.isFinite(base)||Math.abs(base)>1e18)
   throw new RangeError('Choose 10, 25, 50 or 100 maps with valid net income and map time.')
  if(!Array.isArray(drops)||!drops.length||drops.length>100)throw new RangeError('Select 1 to 100 drops with observed counts.')
  if(!Number.isFinite(seed)&&(typeof seed!=='string'||seed.length>256))throw new RangeError('Invalid simulation seed.')
  const random=randomFor(seed),profit=new Float64Array(trials).fill(maps*base)
  let expected=maps*base,rate=0
  for(const d of drops){
   if(!positive(d?.price)||d.price>1e10||!positive(d.count)||!positive(d.maps))
    throw new RangeError('Each drop needs a positive price, count and sample size.')
   const frequency=d.count/d.maps,mean=maps*frequency
   if(!positive(frequency)||!Number.isFinite(1/frequency)||mean>1e8)
    throw new RangeError('Drop rate outside the simulation range.')
   rate+=frequency
   expected+=mean*d.price
   addDrop(profit,mean,d.price,random)
  }
  profit.sort()
  // Use the empirical inverse CDF so quantiles correspond to attainable payouts.
  const hours=maps*minutes/60
  function below(target){
   const cutoff=target*hours
   const tolerance=Number.EPSILON*16*Math.max(Math.abs(cutoff),Math.abs(maps*base))
   let i=0
   while(i<trials&&profit[i]<cutoff-tolerance)i++
   return i
  }
  return {expected,median:profit[trials/2-1],p10:profit[trials/10-1],
   loss:below(0)/trials,above20:(trials-below(20))/trials,above30:(trials-below(30))/trials,above50:(trials-below(50))/trials,
   gap:1/rate,dry:Math.exp(-rate*maps),trials}
 }
 return {simulate}
})()
