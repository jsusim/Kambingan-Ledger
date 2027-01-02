'use strict'
// Normal and quad stash panels have very narrow, regularly spaced dividers.
// Detect the whole lattice independently of tab colours, names and icon art.
const GridLocator=(()=>{
 function locate(pic){
  if(!pic)return null
  const {width:w,height:h,data}=pic,side=Math.min(w,h)
  if(!data||side<264||data.length<w*h*4)return null
  // Cap highlights. Tiny bright icons should contribute much less than long
  // uninterrupted dividers to the one-dimensional profiles.
  const lum=new Uint8Array(w*h),X=new Float64Array(w),Y=new Float64Array(h)
  for(let y=0,k=0;y<h;y++){
   let sum=0
   for(let x=0;x<w;x++,k++){
    // Saturated item art can cross a divider on a crowded tab.
    const r=data[4*k],g=data[4*k+1],b=data[4*k+2]
    const v=Math.max(0,Math.min(43,(r+g)>>1)-Math.min(31,(Math.max(r,g,b)-Math.min(r,g,b))>>1))
    lum[k]=v;X[x]+=v;sum+=v
   }
   Y[y]=sum
  }
  const full=fit(w,h,lum,X,Y)
  if(full||w<h*1.1)return full
  // In wide F8 captures, bright HUD rows can displace every stash divider
  // from the peak list. Retry with just the left panel contributing peaks.
  // Keep the full stride and pixels for all divider and outside-grid tests.
  for(const ratio of [.67,.83]){
   const limit=Math.ceil(h*ratio)
   if(limit<264)continue
   for(let y=0;y<h;y++){
    let sum=0
    for(let k=y*w,end=k+limit;k<end;k++)sum+=lum[k]
    Y[y]=sum
   }
   const panel=fit(w,h,lum,X.subarray(0,limit),Y)
   if(panel)return panel
  }
  return null
 }
 function fit(w,h,lum,X,Y){
  const side=Math.min(X.length,h)
  function peaks(profile){
   const p=[],r=new Float32Array(profile.length)
   for(let i=2;i<profile.length-2;i++){
    let v=profile[i]-Math.min(profile[i-1]+profile[i+1],profile[i-2]+profile[i+2])*.5
    if(i>=4&&i<profile.length-4)v=Math.max(v,profile[i]-(profile[i-4]+profile[i+4])*.5)
    r[i]=v
   }
   for(let i=2;i<r.length-2;i++)if(r[i]>=r[i-1]&&r[i]>r[i+1]&&r[i]>side*1.7)p.push(i)
   return {r,p:p.sort((a,b)=>r[b]-r[a]).slice(0,110).sort((a,b)=>a-b)}
  }
  const px=peaks(X),py=peaks(Y)
  if(px.p.length<2||py.p.length<2)return null
  // Fit one axis from two distant interior lines. The outer rim can be
  // cropped flush with the panel, highlighted, transparent or irregular.
  function axes({r,p},n){
   const out=[]
   for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
    const span=p[j]-p[i]
    if(span<264*(n-4)/n||span>side)continue
    for(let a=1;a<=2;a++)for(let b=1;b<=2;b++){
     const step=span/(n-a-b),len=n*step,start=p[i]-a*step
     if(len<260||len>side+5||start< -3||start+len>r.length+2)continue
     const rad=Math.max(1,Math.floor(len/650))
     let score=0,count=0
     for(let k=1;k<n;k++){
      let best=0,t=Math.round(start+step*k)
      for(let q=t-rad;q<=t+rad;q++)best=Math.max(best,r[q]/len)
      if(best>3.4)count++
      score+=Math.min(22,best)
     }
     if(count>=(n-1)*.72)out.push({start,step,score:score/(n-1)})
    }
   }
   const best=[]
   for(const a of out.sort((l,r)=>r.score-l.score)){
    if(!best.some(b=>Math.abs(a.start-b.start)<2&&Math.abs(a.step-b.step)*n<3))best.push(a)
    if(best.length===16)break
   }
   return best
  }
  // Only accept candidates with consistent contrast along each actual
  // divider in the square. This also filters out UI elements outside it.
  function check(start,other,step,n,vertical){
   const len=step*n,lo=Math.max(0,Math.ceil(other)),hi=Math.min(vertical?h:w,Math.floor(other+len))
   const distance=Math.max(1,Math.round(len/530)),radius=Math.max(1,Math.ceil(len/610))
   const d=vertical?distance:distance*w,inc=vertical?w:1
   function line(t){
    let best=0,at=0
    for(let i=Math.round(t)-radius;i<=Math.round(t)+radius;i++){
     if(i<distance||i+distance>=(vertical?w:h))continue
     let count=0,v=0
     for(let j=lo,k=vertical?j*w+i:i*w+j;j<hi;j++,k+=inc){
      const z=lum[k]-.5*(lum[k-d]+lum[k+d])
      if(z>5)count++
      v+=Math.min(26,Math.max(-14,z))
     }
     if(count>(hi-lo)*.4&&v>best){best=v;at=i}
    }
    return {v:best/(hi-lo),at}
   }
   let total=0,hits=0,sum=0,sq=0,pos=0,moment=0
   for(let i=1;i<n;i++){
    const {at,v}=line(start+i*step)
    if(v<3)continue
    total+=v;hits++;sum+=i;sq+=i*i;pos+=at;moment+=at*i
   }
   if(hits<(n-1)*.81||total<4*(n-1))return null
   // A 24-wide field also has 12-wide harmonics. Reject both an
   // every-other-line fit and an interior 12x12 crop of a larger tab.
   if(n===12){
    let extra=0
    for(let i=.5;i<n;i++)if(line(start+i*step).v>3)extra++
    if(extra>=8)return null
   }
   for(const i of [-1,n+1]){
    const t=start+i*step
    if(line(t).v>5&&line(t+(i<0?-step:step)).v>5)return null
   }
   const pitch=(hits*moment-sum*pos)/(hits*sq-sum*sum)
   return {center:(pos-sum*pitch)/hits+pitch*n/2+.5,pitch,score:total/(n-1)}
  }
  for(const n of [24,12]){
   const xs=axes(px,n),ys=axes(py,n),pairs=[]
   for(const x of xs)for(const y of ys)if(Math.abs(x.step-y.step)*n<=4)pairs.push({x,y,score:x.score+y.score})
   let best=null
   for(const {x,y} of pairs.sort((a,b)=>b.score-a.score).slice(0,12)){
    const cx=check(x.start,y.start,x.step,n,true)
    if(!cx)continue
    const cy=check(y.start,x.start,y.step,n,false)
    if(!cy||Math.abs(cx.pitch-cy.pitch)*n>3)continue
    const step=(cx.pitch+cy.pitch)/2,len=step*n,left=cx.center-len/2,top=cy.center-len/2
    if(left< -2||top< -2||left+len>X.length+2||top+len>h+2)continue
    const score=cx.score+cy.score
    if(!best||best.score<score)best={x:left,y:top,step,n,score}
   }
   if(best)return {x:best.x,y:best.y,step:best.step,n}
  }
  return null
 }
 function occupied(pic,box,row,col){
  const {width:w,height:h,data}=pic,{x,y,step}=box
  const x0=Math.ceil(x+(col+.12)*step),y0=Math.ceil(y+(row+.12)*step)
  const x1=Math.floor(x+(col+.88)*step),y1=Math.floor(y+(row+.88)*step)
  // A clipped slot cannot establish an empty stack.
  if(x0<0||y0<0||x1>w||y1>h||x1<=x0||y1<=y0)return true
  const area=(x1-x0)*(y1-y0)
  let bright=0,sum=0
  for(let j=y0;j<y1;j++)for(let i=x0,p=4*(w*j+i);i<x1;i++,p+=4){
   const v=Math.max(data[p],data[p+1],data[p+2])
   if(v>=32&&++bright>=Math.max(2,area*.006))return true
   sum+=v
  }
  return sum/area>14
 }
 return {locate,occupied}
})()
