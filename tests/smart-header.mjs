import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInThisContext} from 'node:vm'
const load=name=>readFileSync(new URL('../web/'+name,import.meta.url),'utf8')
const {extract,distance,matches}=runInThisContext('(()=>{'+load('smart-tab.js')+'\nreturn SmartTab})()')
const locate=runInThisContext('(()=>{'+load('grid-locator.js')+'\nreturn GridLocator.locate})()')
// Positioned like the reported price tabs. Synthetic lettering makes it
// possible to change one glyph without changing the button width or colour.
function panel({n=12,len=630,pos=424,neighbor=85,color=[78,89,3],visible=true,
 active=true,both=false,duplicate=false,variant=0,border=true,noise=0}={}){
 const x=17,y=133,width=x+len+44,height=y+len+5,step=len/n,scale=len/630
 const data=new Uint8ClampedArray(4*width*height)
 const paint=(i,j,c)=>{const k=4*(j*width+i)
  for(let b=0;b<3;b++)data[k+b]=c[b]+noise*((k%5)-2)
  data[k+3]=255
 }
 const edge=i=>Math.abs(i-Math.round(i/step)*step)<.51
 for(let j=0;j<len;j++)for(let i=0;i<len;i++){
  const v=edge(i)||edge(j)?42:6
  paint(i+x,j+y,[v,v,v-2])
 }
 function rect(l,t,w,h,c){
  for(let j=Math.round(t*scale);j<Math.round((t+h)*scale);j++)
   for(let i=Math.round(l*scale);i<Math.round((l+w)*scale);i++)paint(x+i,y+j-1,c)
 }
 if(border)rect(0,0,630,1,color.map(c=>Math.round(c*1.4)))
 function label(l,selected,which){
  rect(l,-26,148,selected?26:23,color)
  if(!visible)return
  const ink=[225,209,148]
  for(let i=0;i<13;i++){
   const left=l+10+i*10
   if(i===7){
    const glyph=which?[7,1,7,4,7]:[2,6,2,2,7]
    for(let k=0;k<5;k++)for(let b=0;b<3;b++)if(glyph[k]&(4>>b))rect(left+2*b,-21+k*3,2,3,ink)
   }else{
    rect(left,-21,2,13,ink)
    rect(left,-21+(i%4)*3,6,2,ink)
   }
  }
 }
 label(pos,active,variant)
 if(neighbor!==null)label(neighbor,both,duplicate?variant:1-variant)
 const pic={width,height,data}
 const box=locate(pic)
 assert.equal(box?.n,n)
 return {pic,box}
}
const read=options=>{const {pic,box}=panel(options);return extract(pic,box)}
for(const n of [12,24]){
 const base=read({n})
 assert.ok(base)
 assert.equal(distance(base,JSON.parse(JSON.stringify(base))),0)
 assert.ok(matches(base,read({n,pos:46,neighbor:330,noise:1})))
 assert.ok(matches(base,read({n,pos:205,neighbor:null,len:945})))
 assert.ok(matches(base,read({n,pos:28,neighbor:245,len:1260})))
 const color=[35,31,25],grey=read({n,color}),scaled=read({n,color,pos:28,neighbor:null,len:720})
 assert.ok(matches(grey,scaled))
 assert.equal(distance(grey,scaled),distance(scaled,grey))
 assert.equal(matches(base,read({n,variant:1})),false)
 assert.equal(matches(base,read({n,variant:1,pos:46,neighbor:330})),false)
 assert.equal(matches(base,read({n,color:[27,63,113]})),false)
 assert.equal(read({n,active:false}),null)
 assert.equal(read({n,both:true}),null)
 assert.equal(read({n,duplicate:true}),null)
 assert.equal(read({n,visible:false}),null)
 assert.equal(read({n,pos:8,neighbor:null}),null)
 assert.equal(read({n,border:false}),null)
 const {pic,box}=panel({n})
 assert.equal(extract({...pic,data:pic.data.subarray(0,100)},box),null)
 assert.equal(extract(pic,{...box,y:0}),null)
 assert.equal(extract(pic,{...box,y:box.y+.7}).w,base.w)
}
assert.equal(matches(read({n:12}),read({n:24})),false)
assert.equal(matches(null,null),false)
assert.equal(matches({v:1},read({})),false)
assert.equal(matches({},{}),false)
console.log('Active tab identity, scrolling, scaling, ambiguous headers, repeated labels and price changes passed.')

// Exercise the production grid importer and device cache, not just distances.
const test=runInThisContext('(()=>{'+['scan','smart-tab','grid-locator','grid-import'].map(x=>load(x+'.js')).join('\n;\n')+`
 const device={tabs:[]},data={s:{frames:[]}},persist=()=>{},render=()=>{},confirm=()=>true
 const GridIcons={identify:()=>null},GridCount={read:()=>null}
 return {GridImport,device,data}
})()`)
for(const n of [12,24]){
 const take=o=>test.GridImport.scan(panel({n,...o}).pic)
 const first=take({})
 assert.ok(first.key)
 assert.equal(first.matched,false)
 const label='Loot '+n
 test.GridImport.remember(first,label)
 assert.deepEqual(Object.keys(test.device.gridTabs.at(-1)).sort(),['key','n','tab'])
 const other=take({variant:1})
 assert.equal(other.tab,'')
 assert.equal(other.matched,false)
 const moved=take({pos:46,neighbor:330,noise:1})
 assert.equal(moved.matched,true)
 assert.equal(moved.tab,label)
 assert.equal(take({visible:false}).matched,false)
 assert.equal(take({duplicate:true}).matched,false)
 test.GridImport.remember(first,'Twin '+n)
 const ambiguous=take({})
 assert.equal(ambiguous.matched,false)
 assert.equal(ambiguous.ambiguous,true)
 assert.equal(ambiguous.tab,'')
 test.GridImport.forget('Twin '+n)
 assert.equal(take({}).tab,label)
 assert.equal(test.data.s.frames.length,0)
}
console.log('Grid cache, distinct names, ambiguous matches, layout isolation and selective forget passed.')
