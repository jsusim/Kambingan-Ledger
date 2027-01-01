'use strict'
// Numbers move with the item in a regular stash grid. Search the upper-left
// corner only and keep every sample inside the current cell.
const GridCount=(()=>{
 const templates=new Map()
 function strokes(blur){
  if(!templates.has(blur))templates.set(blur,CurrencyScanner.glyphs.map(({n,tpl,w})=>{
   const ink=tpl.map((v,i)=>{
    const l=i%w?tpl[i-1]:0,r=i%w!==w-1?tpl[i+1]:0
    return (1-4*blur)*v+blur*(l+r+(tpl[i-w]||0)+(tpl[i+w]||0))
   })
   return {w,n,ink,norm:Math.sqrt(ink.reduce((s,v)=>s+v*v,0))}
  }))
  return templates.get(blur)
 }
 function trial(data,w,left,top,right,bottom,base){
  const k=(right-left)/base,blur=k<.6 ? .15 : k<.8 ? .08 : 0
  const glyphs=strokes(blur),lum=new Float32Array(58*24)
  for(let y=0;y<24;y++){
   const v=top+k*(y+.5)-.5,iy=Math.floor(v),b=v-iy
   if(iy<top||iy+1>=bottom)continue
   for(let x=0;x<Math.min(base,58);x++){
    const u=left+k*(x+.5)-.5,ix=Math.floor(u),a=u-ix
    if(ix<left||ix+1>=right)continue
    const p=(iy*w+ix)*4
    const get=c=>(data[p+c]*(1-a)+data[p+c+4]*a)*(1-b)+(data[p+4*w+c]*(1-a)+data[p+4*w+c+4]*a)*b
    const r=get(0),g=get(1),bl=get(2)
    lum[y*58+x]=Math.max(0,(r+g+bl)/3-.6*(Math.max(r,g,bl)-Math.min(r,g,bl))-65)
   }
  }
  let start=0,value='',sum=0,min=1,gap=1,next=0,line=0,end=0
  for(let digit=0;digit<6;digit++){
   const list=[]
   for(const {w:gw,n,ink,norm} of glyphs){
    let best={score:0}
    for(let j=digit?line-1:0;j<=(digit?line+1:8);j++){
     for(let i=digit?next-1:1;i<=(digit?next+1:9);i++){
      if(j<0||i+gw>base)continue
      let dot=0,mag=0,q=0
      for(let y=j;y<j+14;y++){
       for(let p=y*58+i;p<y*58+i+gw;p++){
        const f=lum[p];dot+=ink[q++]*f;mag+=f*f
       }
      }
      const score=dot/(norm*Math.sqrt(mag+1))
      if(score>best.score)best={score,n,x:i,y:j,next:i+gw,energy:Math.sqrt(mag/gw/14)}
     }
    }
    list.push(best)
   }
   list.sort((a,b)=>b.score-a.score)
   const best=list[0];end=best.score
   if(best.score<.79||best.energy<36)break
   if(!digit){if(!best.n)return null;line=best.y;start=best.x}
   next=best.next;value+=best.n
   gap=Math.min(gap,best.score-list[1].score)
   min=Math.min(min,best.score);sum+=best.score
  }
  if(!value||value.length>5||next>base-3)return null
  // Refuse a clipped count and detect unexplained light just after a
  // possible prefix. This prevents e.g. 107 from silently becoming 10.
  let extra=0
  for(let y=line+1;y<line+13;y++)for(let x=next+1;x<Math.min(next+7,base);x++)
   if(lum[y*58+x]>112)extra++
  let before=0
  for(let y=line+1;y<line+13;y++)for(let x=1;x<start-1;x++)if(lum[y*58+x]>100)before++
  // A distant single stroke on a tiny label may be the second 1 in 11.
  if(before>3||k<.6&&value==='1'&&start>7)return null
  return {value:+value,k,base,remaining:base-next,score:(sum/value.length+min)*.5,gap,min,end,extra}
 }
 function read({data,width,height},box,row,col){
  const {x,y,step,n}=box
  const left=Math.round(x+step*col),top=Math.round(y+step*row),right=Math.round(x+step*(col+1)),bottom=Math.round(y+step*(row+1))
  const fail={count:null,ok:false}
  if(!(step>=23&&left>=0&&top>=0&&right<=width&&bottom<=height))return fail
  const results=[]
  // Test a label scaled with the icon and, on quads, the larger UI fonts.
  for(const base of n===24?[53,58,40,27]:[53,58]){
   const res=trial(data,width,left,top,right,bottom,base)
   if(res)results.push(res)
  }
  results.sort((a,b)=>b.score-a.score)
  const topHit=results[0]
  if(!topHit)return fail
  const {value:count,min,gap,end,extra,score,remaining,k,base}=topHit
  // At quad resolution, the right stroke of a 3 can resemble a 1,
  // and a blurred 2 can resemble a 7. Require a wide lead in both cases.
  if(min<.86||remaining<8&&extra>3||base===27&&remaining<7)return fail
  if(count===1&&(min<.9||k<.7&&gap<.1))return fail
  if(k<.6&&(min<.87||/[17]/.test(count)&&gap<.085))return fail
  if(results.some(r=>String(r.value).length>String(count).length&&String(r.value).includes(String(count))&&r.min>=.79))return fail
  if(gap<.02||end>.78||extra>=6||results.some(r=>r.value!==count&&r.score>=score-.035))return fail
  return {count,ok:true}
 }
 return {read}
})()

