import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const load=name=>readFileSync(new URL('../web/'+name+'.js',import.meta.url),'utf8')
const {Digits,CustomMatch}=runInNewContext(load('scan')+'\n;'+load('custom-match')+'\n;({Digits,CustomMatch})')
const original={width:1280,height:720},large={width:1600,height:900}
function pixels(c,[x,y,width,height]){
 const data=new Uint8ClampedArray(width*height*4)
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const col=Math.floor((x+i)*1280/c.width),row=Math.floor((y+j)*720/c.height)
  const value=col>=48&&col<112&&row>=44&&row<84?((col<80)===(row<64)?36:190):0
  data.set(c.flat?[255,0,0,255]:[value+(c.bias||0),value+12+(c.bias||0),value+24+(c.bias||0),255],4*(j*width+i))
 }
 return {width,height,data}
}
const marker=[48,44,64,40],sig=Digits.signature(pixels(original,marker))
const tab={name:'Stones',w:1280,h:720,marker:{r:marker,sig},
 slots:[{name:'Chaos Orb',r:[1243,704,37,16],ref:{sig,value:66}}]}
const before=JSON.stringify(tab)
const find=(c,tabs=[tab])=>CustomMatch.find(c,tabs,pixels)
assert.equal(find(original),tab)
assert.equal(find({...original,bias:12}),tab)
assert.equal(find({...original,bias:14}),null)
const mapped=find(large)
assert.equal(mapped.scaled,true)
assert.equal(mapped.w,1600)
assert.equal(mapped.h,900)
assert.deepEqual([...mapped.marker.r],[60,55,80,50])
assert.deepEqual([...mapped.slots[0].r],[1554,880,46,20])
assert.equal(mapped.slots[0].ref,undefined)
assert.equal(find({width:960,height:540}).scaled,true)
assert.equal(find({...large,bias:10}),null)
assert.equal(find({width:1400,height:900}),null)
assert.equal(find({width:1920,height:1080}),null)
const near={...tab,name:'Maps',marker:{r:marker,sig:sig.map(v=>v+5)}}
assert.equal(find(original,[near,tab]),null)
assert.equal(find(large,[tab,near]),null)
assert.equal(find(large,[tab,mapped]),null)
const flat={...original,flat:true}
assert.equal(find(flat,[{...tab,marker:{r:marker,sig:Digits.signature(pixels(flat,marker))}}]),null)
assert.equal(find(original,[null,{}, {...tab,marker:{r:[-1,44,64,40],sig}}, {...tab,slots:[null]}]),null)
assert.equal(JSON.stringify(tab),before)
console.log('Custom stash layouts passed · resize, count isolation, ambiguity, invalid markers')
