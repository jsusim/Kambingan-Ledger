'use strict'
// Device-local, position-independent visual identity for free-placement tabs.
// Require one continuous join to the panel rim. If a join, label or duplicate
// cannot be resolved, leave the name to the player. No OCR or screenshot saved.
const SmartTab=(()=>{
 const peak=c=>Math.max(...c)
 const median=a=>a.sort((x,y)=>x-y)[a.length>>1]
 const rgb=rows=>[0,1,2].map(i=>median(rows.map(c=>c[i])))
 const hueGap=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x/peak(a)-b[i]/peak(b))))
 const valid=a=>a?.v===1&&[12,24].includes(a.n)&&Number.isInteger(a.w)&&a.w>=42&&a.w<=530&&
  Array.isArray(a.c)&&a.c.length===3&&a.c.every(x=>Number.isInteger(x)&&x>=0&&x<=255)&&peak(a.c)>0&&
  Array.isArray(a.s)&&a.s.length===Math.round(a.w/2.5)&&a.s.every(x=>Number.isInteger(x)&&x>=0&&x<1048576)
 function distance(a,b){
  if(!valid(a)||!valid(b)||a.n!==b.n||Math.abs(a.w-b.w)>3||hueGap(a.c,b.c)>.16||Math.abs(peak(a.c)-peak(b.c))>28)return Infinity
  // Compare contrast profiles. A single changed character (e.g. a price)
  // matters even in a long label. Allow a fractional pixel of edge movement.
  const size=Math.min(a.s.length,b.s.length)
  const at=(s,p,bit)=>(s[p]>>bit)&15
  const val=(s,p,bit)=>(at(s,Math.floor(p),bit)+at(s,Math.ceil(p),bit))/2
  let best=Infinity
  for(const [da,db] of [[0,0],[0,-.5],[0,.5],[-.5,0],[.5,0]]){
   let total=0,window=0,worst=0
   const costs=[]
   for(let x=0;x<size;x++){
    const j=x+(a.s.length-size)/2+da, k=x+(b.s.length-size)/2+db
    let d=0
    for(let bit=0;bit<20;bit+=4)d+=(val(a.s,j,bit)-val(b.s,k,bit))**2
    costs.push(d);total+=d;window+=d-(costs[x-4]||0);worst=Math.max(worst,window)
   }
   // An isolated change in an otherwise identical capture is particularly
   // suspicious. Give it less tolerance than uniform resampling noise.
   const noise=Math.sqrt((total-worst)/(5*(size-4)))
   best=Math.min(best,Math.max(Math.sqrt(total/(5*size))/1.55,Math.sqrt(worst/20)/Math.min(2.45,1.2+noise)))
  }
  return best
 }
 function extract(pic,box){
  if(!pic||!box||![12,24].includes(box.n))return null
  const {width,height,data}=pic,{x,y,step,n}=box,len=n*step,scale=len/630
  if(!data||!Number.isInteger(width)||!Number.isInteger(height)||data.length<width*height*4||!Number.isFinite(x+y+len)||scale<.72||
   x< -2||x+len>width+2||y<28*scale||y+len>height+2)return null
  const pixel=(u,v)=>{
   const p=4*(v*width+u)
   return [data[p],data[p+1],data[p+2]]
  }
  const samples=(l,r,v,inc=1)=>{
   const row=[]
   for(let u=l;u<r;u+=inc)row.push(pixel(u,v))
   return row
  }
  const left=Math.round(x+6*scale),right=Math.round(x+len-6*scale)
  // Find the horizontal frame independently of fractional grid fitting.
  let rim=null,score=0
  for(let v=Math.floor(y-5*scale);v<=Math.round(y+scale);v++){
   const row=samples(left,right,v,Math.max(1,Math.round(4*scale)))
   const c=rgb(row),coverage=row.filter(p=>peak(p)>18&&hueGap(p,c)<.23&&Math.abs(peak(p)-peak(c))<38).length/row.length
   // A row of same-colour buttons can be brighter than the frame. It
   // cannot serve as the rim unless it also crosses the button gutters.
   const quality=peak(c)*coverage
   if(coverage>.58&&row.filter(p=>peak(p)>16).length>row.length*.96&&quality>score){rim={v,c};score=quality}
  }
  if(!rim||score<21)return null
  const row=d=>Math.round(rim.v-d*scale)
  if(row(23)<0)return null
  // Separate buttons by dark gutters. Work in screen pixels until the
  // last step so compression or a one-pixel border needn't shift the label.
  const buttons=[]
  let start=null
  for(let u=left;u<=right;u++){
   let ink=0
   for(let v=row(21);v<row(6);v++)if(peak(pixel(u,v))>=22)ink++
   const inside=u<right&&ink>=(row(6)-row(21))*.7
   if(inside&&start===null)start=u
   if(!inside&&start!==null){
    const last=buttons.at(-1)
    if(last&&start-last.r<=Math.max(1,scale))last.r=u
    else buttons.push({l:start,r:u})
    start=null
   }
  }
  const candidates=[]
  for(const {l,r} of buttons){
   const w=Math.round((r-l)/scale)
   if(w<42||w>530||l<x+20*scale||r>x+len-20*scale)continue
   const lo=l+Math.round(5*scale),hi=r-Math.round(5*scale)
   const c=rgb([...samples(lo,hi,row(21)),...samples(lo,hi,row(5))])
   if(peak(c)<24)continue
   let join=1
   for(let v=row(4);v<rim.v;v++){
    const line=samples(lo,hi,v)
    join=Math.min(join,line.filter(p=>peak(p)>Math.max(15,peak(c)*.27)&&hueGap(p,c)<.34).length/line.length)
   }
   if(hueGap(c,rim.c)>.28)join=0
   // Quantise local text contrast into five 4-bit bands per column. Compare
   // shapes, not exact colours, to support dark and light lettering alike.
   const s=[],cols=Math.round(w/2.5),lum=p=>(p[0]*3+p[1]*5+p[2]*2)/10
   let visible=0
   for(let i=0;i<cols;i++){
    const a=l+(r-l)*i/cols,b=l+(r-l)*(i+1)/cols
    let column=0
    for(let j=0;j<5;j++){
     const top=rim.v-scale*(22-3.4*j),bottom=top+scale*3.4
     let contrast=0
     for(let v=Math.floor(top);v<bottom;v++)for(let u=Math.floor(a);u<b;u++){
      if(u<lo||u>=hi)continue
      const weight=(Math.min(u+1,b)-Math.max(u,a))*(Math.min(v+1,bottom)-Math.max(v,top))
      contrast+=weight*Math.max(0,Math.abs(lum(pixel(u,v))-lum(c))-17)
     }
     const digit=Math.min(15,Math.round(contrast/((b-a)*(bottom-top)*7)))
     column+=digit<<(j*4)
     if(digit>=4)visible++
    }
    s.push(column)
   }
   candidates.push({join,key:visible>=9?{v:1,n,w,c,s}:null})
  }
  const active=candidates.filter(a=>a.join>.45)
  if(active.length!==1||active[0].join<.78||!active[0].key)return null
  const {key}=active[0]
  if(candidates.some(a=>a.key!==key&&distance(a.key,key)<1.45))return null
  return key
 }
 return {extract,distance,matches:(a,b)=>distance(a,b)<=1}
})()
