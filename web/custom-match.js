'use strict'
// Reuse a saved custom layout only when its fixed marker is distinctive.
// The caller reviews every resized match before any balances change.
const CustomMatch=(()=>{
 const validSize=n=>Number.isInteger(n)&&n>0&&n<=16384
 function rect(r,tab,sx,sy){
  if(!Array.isArray(r)||r.length!==4||!r.every(Number.isInteger))return null
  const [x,y,w,h]=r
  if(x<0||y<0||w<=0||h<=0||x+w>tab.w||y+h>tab.h)return null
  const left=Math.round(x*sx),top=Math.round(y*sy)
  const width=Math.round((x+w)*sx)-left,height=Math.round((y+h)*sy)-top
  return width&&height?[left,top,width,height]:null
 }
 function detailed(sig){
  // A flat coloured tile can have high variation across RGB channels.
  // Require some contrast between positions within a channel as well.
  if(!Array.isArray(sig)||sig.length!==480||!sig.every(n=>Number.isInteger(n)&&n>=0&&n<=255)||!Digits.distinctive(sig))return false
  const means=[0,0,0]
  for(let i=0;i<sig.length;i++)means[i%3]+=sig[i]/160
  return sig.reduce((sum,v,i)=>sum+(v-means[i%3])**2,0)>sig.length*36
 }
 function find(c,tabs,pixels){
  if(!validSize(c.width)||!validSize(c.height)||!Array.isArray(tabs))return null
  const options=[]
  for(const tab of tabs){
   if(!validSize(tab?.w)||!validSize(tab.h)||typeof tab.name!=='string'||!tab.name.trim()||
      !Array.isArray(tab.slots)||!tab.slots.length||!detailed(tab.marker?.sig))continue
   const sx=c.width/tab.w,sy=c.height/tab.h,scaled=sx!==1||sy!==1
   if(sy<.75||sy>4/3||Math.abs(c.width-tab.w*sy)>2)continue
   const r=rect(tab.marker.r,tab,sx,sy)
   if(!r||tab.marker.r[2]<16||tab.marker.r[3]<10||tab.marker.r[2]*tab.marker.r[3]>400000)continue
   const observed=Digits.signature(pixels(c,r))
   if(!detailed(observed))continue
   options.push({tab,scaled,sx,sy,r,d:Digits.distance(tab.marker.sig,observed)})
  }
  options.sort((a,b)=>a.d-b.d)
  const best=options[0]
  if(!best||best.d>(best.scaled?9:13)||options[1]&&options[1].d-best.d<(best.scaled?8:6))return null
  const {tab,scaled,sx,sy,r}=best,slots=[]
  for(const slot of tab.slots){
   const box=rect(slot?.r,tab,sx,sy)
   if(!box||typeof slot.name!=='string'||!slot.name.trim()||slot.r[2]<5||slot.r[3]<6||
      slot.r[2]*slot.r[3]>80000||slot.r[3]>160)return null
   // Count references are pixel-specific. Always read fresh digits at a new size.
   if(scaled)slots.push({name:slot.name,r:box})
  }
  return scaled?{...tab,w:c.width,h:c.height,marker:{...tab.marker,r},slots,scaled:true}:tab
 }
 return {find,detailed}
})()
