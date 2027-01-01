'use strict';
// Stack-label OCR. The input is always a rectangle on a file selected by its owner.
const Digits=(()=>{
function runs(a){
 let o=[],s=-1;
 for(let i=0;i<=a.length;i++){
  if(a[i]){if(s<0)s=i}
  else if(s>=0){o.push([s,i]);s=-1}
 }
 return o
}
function glyph(mat,w,h,x0,x1){
 let a=h,b=-1,n=0
 for(let y=0;y<h;y++)for(let x=x0;x<x1;x++)if(mat[w*y+x]){a=Math.min(a,y);b=Math.max(b,y);n++}
 let dy=b+1-a,dx=x1-x0;
 if(dy<4||dx<1||dx/dy>1.45)return null
 let v=[];
 for(let j=0;j<18;j++)for(let i=0;i<12;i++){
  let total=0
  for(let k=0;k<2;k++)for(let l=0;l<2;l++)total+=mat[(a+Math.floor((2*j+k+.5)*dy/36))*w+x0+Math.floor((2*i+l+.5)*dx/24)]
  v.push(total/4)
 }
 v.push(dx/dy,n/dx/dy)
 for(let f=0;f<glyphModel.length;f++){
  let {w:weights,b:biases}=glyphModel[f]
  let next=weights.map((row,i)=>{let r=biases[i];for(let j=0;j<row.length;j++)r+=v[j]*row[j];return f<glyphModel.length-1?Math.max(0,r):r})
  v=next
 }
 let max=Math.max(...v),idx=v.indexOf(max),p=1/v.reduce((s,i)=>s+Math.exp(i-max),0)
 return {idx,p,a,b,dx,dy}
}
function attempt(light,w,h,threshold){
 const m=light.map(x=>+(x>=threshold)),columns=new Uint16Array(w);
 for(let i=0;i<m.length;i++)columns[i%w]+=m[i]
 const parts=runs(columns)
 if(parts.length<1||parts.length>12)return null
 let chars=[],uncertain=false
 for(let [x,z] of parts){
   const g=glyph(m,w,h,x,z);
   if(!g||g.dy<Math.max(5,h*.38)||g.idx>9){uncertain=true;continue}
   if(g.dx/g.dy<.16||g.dx/g.dy>1.05||g.a===0||g.b>=h-1||x===0||z===w)uncertain=true
   chars.push(g);
 }
 if(!chars.length||chars.length>7)return null
 let value=chars.map(a=>a.idx).join('');
 if((value.length>1&&value[0]==='0')||Math.max(...chars.map(c=>c.dy))/Math.min(...chars.map(c=>c.dy))>1.3)uncertain=true
 return {value,uncertain,score:Math.min(...chars.map(a=>a.p))}
}
function read({width:w,height:h,data:d}){
 if(w<3||h<6||w*h>80000)return {value:'',ok:false}
 const light=new Uint8Array(w*h)
 for(let i=0;i<light.length;i++){
   let r=d[i*4],g=d[i*4+1],b=d[i*4+2],min=Math.min(r,g,b),max=Math.max(r,g,b)
   light[i]=Math.max(0,Math.round((r+g+b)/3-.55*(max-min)))
 }
 let votes=new Map()
 for(let t of [115,138,159,183,202,222]){
  let result=attempt(light,w,h,t)
  if(!result)continue
  let p=votes.get(result.value)||{value:result.value,good:0,count:0,strength:0}
  p.count++;p.good+=Number(!result.uncertain&&result.score>.965)
  p.strength+=result.score*(result.uncertain?.25:1)
  votes.set(result.value,p)
 }
 let list=[...votes.values()].sort((a,b)=>b.strength-a.strength),best=list[0]
 if(!best)return {value:'',ok:false}
 return {value:best.value,ok:best.good>=3&&best.count>=4&&!list.slice(1).some(x=>x.good>=1||x.count>=2)}
}
function signature({width:w,height:h,data:d}){
 const sig=[]
 for(let j=0;j<10;j++)for(let i=0;i<16;i++){
  let sum=[0,0,0],n=0
  for(let y=Math.floor(j*h/10);y<Math.ceil((j+1)*h/10);y++)for(let x=Math.floor(i*w/16);x<Math.ceil((i+1)*w/16);x++){
   let k=(y*w+x)*4;for(let c=0;c<3;c++)sum[c]+=d[k+c];n++
  }
  for(let c of sum)sig.push(Math.round(c/n))
 }
 return sig
}
function distance(a,b){
 if(a.length!==b.length||!a.length)return 255
 return Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])**2,0)/a.length)
}
function distinctive(a){
 let mean=a.reduce((s,v)=>s+v,0)/a.length
 return Math.sqrt(a.reduce((s,v)=>s+(v-mean)**2,0)/a.length)>17
}
return {read,signature,distance,distinctive}
})();
