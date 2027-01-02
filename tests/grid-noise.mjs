import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInThisContext} from 'node:vm'

const source=readFileSync(new URL('../web/grid-locator.js',import.meta.url),'utf8')
const {locate,occupied}=runInThisContext('(()=>{'+source+'\nreturn GridLocator})()')

// F8 captures the entire client. Bright horizontal HUD stripes to the right
// of the stash make the 110 strongest full-width peaks unrelated to the tab.
function capture(n,len,x,y,hud=true){
 const width=1920,height=1080,data=new Uint8ClampedArray(width*height*4).fill(9)
 function line(left,right,row,v){
  data.fill(v,4*(row*width+left),4*(row*width+right))
 }
 if(hud)for(let row=1;row<height;row+=5)line(x+len+18,width,row,80)
 if(n){
  const step=len/n,ink=n===12?47:32
  for(let i=0;i<=n;i++){
   const p=Math.round(i*step)
   line(x,x+len,y+p,ink)
   for(let j=y;j<y+len;j++)line(x+p,x+p+1,j,ink)
  }
  for(let row=0;row<6;row++){
   const left=x+Math.round((n-.5)*step)
   line(left,left+6,y+Math.round((n-.5)*step)+row,190)
  }
 }
 return {width,height,data}
}
for(const n of [12,24]){
 // Both retry widths, plus an ordinary full image offset beyond those widths.
 for(const [len,x,y,hud] of [[630,16,125,true],[795,24,169,true],[630,915,125,false]]){
  const pic=capture(n,len,x,y,hud),box=locate(pic)
  assert.equal(box?.n,n)
  assert.ok(Math.abs(box.x-x)<1.5&&Math.abs(box.y-y)<1.5&&Math.abs(box.step*n-len)<2)
  assert.equal(occupied(pic,box,n-1,n-1),true)
  assert.equal(occupied(pic,box,0,0),false)
 }
}
assert.equal(locate(capture(0,630,16,125)),null)
const clipped=capture(24,630,16,125)
clipped.height=641
assert.equal(locate(clipped),null)
console.log('Wide capture grid detection passed with HUD noise, offset grids and missing or clipped tabs.')
