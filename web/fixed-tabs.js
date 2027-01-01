'use strict'
// Fixed tradeable slots. Position maps follow the game grid, independent of tab
// names, border colours, stored quantities, or icon highlights.
const FixedTabs=(()=>{
const grids=[
 // Fragments subtab only. The two Triskelions, Ritual pieces, Delirium
 // pieces and invitation can also live in their own separate stash tabs.
 {tab:'Fragments',
  cols:[55,84,91,112,123,139,151,200,207,232,244,278,300,305,361,365,388,399,422,455,467,493,523,554,575,610],
  rows:[233,267,290,321,378,389,498,542,599,644,700],
  anchors:[233,321,389,542,644],
  keys:[91,244,278,305,361,388,467,575],
  slots:[
   [244,232,"Ancient Crisis Fragment"],
   [305,232,"Weathered Crisis Fragment"],
   [365,232,"Faded Crisis Fragment"],
   [84,321,"Breach Splinter"],
   [150,321,"Breachstone"],
   [90,388,"Breachlord Sac",111,111],
   [304,321,"Origin Spark"],
   [278,388,"Origin Cradle",111,111],
   [466,266,"Shattered Triskelion",111,111],
   [466,388,"The Triskelion Reforged",111,111],
   [55,542,"An Audience with the King"],
   [123,542,"Head of the King",111,58],
   [244,542,"Call of the Shadows"],
   [331,542,"Simulacrum Splinter"],
   [398,542,"Simulacrum"],
   [466,542,"Raven's Reflection"],
   [553,542,"Kulemak's Invitation"],
   [244,643,"Deadly Fate"],
   [305,643,"Cowardly Fate"],
   [365,643,"Victorious Fate"],
  ]},
 {tab:'Expedition',
  cols:[102, 136, 159, 169, 193, 204, 219, 226, 237, 260, 271, 294, 304, 328, 338, 361, 372, 395, 406, 429, 439, 448, 463, 473, 496, 507, 530, 564],
  rows:[177, 234, 273, 382, 400, 457, 468, 524, 542, 598, 609, 666, 684, 740],
  anchors:[177, 542, 609, 684],
  keys:[204, 271, 328, 338, 406, 463],
  slots:[
   [169, 176, "Expedition Logbook"],
   [237, 176, "Medved's Saga"],
   [304, 176, "Vorana's Saga"],
   [372, 176, "Uhtred's Saga"],
   [439, 176, "Olroth's Saga"],
   [204, 399, "Verisium"],
   [271, 399, "Exceptional Verisium"],
   [405, 399, "Liquid Verisium"],
   [204, 467, "Medved's Crest of the Circle"],
   [271, 467, "Vorana's Crest of the Scythe"],
   [338, 467, "Uhtred's Crest of the Chalice"],
   [405, 467, "Olroth's Crest of the Sun"],
   [102, 541, "Runic Alloy"],
   [169, 541, "Adaptive Alloy"],
   [237, 541, "Protective Alloy"],
   [304, 541, "Expansive Alloy"],
   [372, 541, "Swift Alloy"],
   [439, 541, "Cyclonic Alloy"],
   [507, 541, "Prismatic Alloy"],
   [135, 608, "Mystic Alloy"],
   [203, 608, "Sovereign Alloy"],
   [271, 608, "Celestial Alloy"],
   [338, 608, "Transcendent Alloy"],
   [405, 608, "The Runebinder's Alloy"],
   [473, 608, "The Runefather's Alloy"],
   [204, 683, "Blazing Flux"],
   [271, 683, "Chilling Flux"],
   [338, 683, "Crackling Flux"],
   [405, 683, "Void Flux"],
   [218, 272, "Shattered Triskelion", 112, 112],
   [337, 272, "The Triskelion Reforged", 112, 112],
  ]},
 {tab:'Ritual',
  cols:[109, 126, 140, 165, 170, 182, 187, 196, 200, 204, 226, 231, 243, 256, 260, 275, 279, 287, 318, 331, 335, 375, 379, 391, 405, 410, 435, 440, 462, 466, 480, 484, 496, 501, 540, 557],
  rows:[152, 208, 253, 309, 341, 397, 401, 458, 489, 545, 577, 633, 678, 734],
  anchors:[152, 341, 401, 489, 678],
  keys:[170, 187, 231, 379, 435, 440, 496],
  slots:[
   [205, 151, "An Audience with the King"],
   [279, 151, "Head of the King", 112, 58],
   [405, 151, "Call of the Shadows"],
   [205, 253, "Omen of Homogenising Coronation"],
   [349, 253, "Omen of Gambling"],
   [410, 253, "Omen of Bartering"],
   [109, 341, "Omen of Sinistral Exaltation"],
   [170, 341, "Omen of Dextral Exaltation"],
   [231, 341, "Omen of Greater Exaltation"],
   [140, 401, "Omen of Homogenising Exaltation"],
   [201, 401, "Omen of Catalysing Exaltation"],
   [318, 341, "Omen of Sinistral Erasure"],
   [379, 341, "Omen of Dextral Erasure"],
   [440, 341, "Omen of Whittling"],
   [318, 401, "Omen of Chaotic Rarity"],
   [379, 401, "Omen of Chaotic Quantity"],
   [440, 401, "Omen of Chaotic Monsters"],
   [501, 401, "Omen of Chaotic Effectiveness"],
   [126, 489, "Omen of Sinistral Annulment"],
   [187, 489, "Omen of Dextral Annulment"],
   [275, 489, "Omen of Chance"],
   [336, 489, "Omen of the Ancients"],
   [423, 489, "Omen of the Blessed"],
   [484, 489, "Omen of Sanctification"],
   [126, 577, "Omen of Dextral Crystallisation"],
   [187, 577, "Omen of Sinistral Crystallisation"],
   [109, 678, "Omen of Resurgence"],
   [170, 678, "Omen of Amelioration"],
   [231, 678, "Omen of Refreshment"],
   [318, 678, "Omen of the Hunt"],
   [379, 678, "Omen of Answered Prayers"],
   [440, 678, "Omen of Secret Compartments"],
   [501, 678, "Omen of Reinforcements"],
  ]},
 {tab:'Delirium',
  cols:[83, 96, 117, 139, 150, 166, 173, 184, 206, 218, 222, 235, 240, 266, 274, 292, 306, 323, 347, 362, 372, 393, 404, 427, 442, 449, 461, 483, 495, 511, 517, 528, 551, 568, 584],
  rows:[182, 238, 250, 306, 324, 380, 391, 447, 476, 532, 543, 599, 631, 687],
  anchors:[324, 391, 476, 543, 631],
  keys:[83, 184, 206, 306, 362, 495, 551],
  slots:[
   [266, 182, "Simulacrum Splinter"],
   [346, 182, "Simulacrum"],
   [305, 249, "Raven's Reflection"],
   [83, 324, "Diluted Liquid Ire"],
   [150, 324, "Diluted Liquid Guilt"],
   [217, 324, "Diluted Liquid Greed"],
   [393, 324, "Liquid Disgust"],
   [460, 324, "Liquid Despair"],
   [528, 324, "Concentrated Liquid Fear"],
   [116, 391, "Liquid Paranoia"],
   [184, 391, "Liquid Envy"],
   [427, 391, "Concentrated Liquid Suffering"],
   [494, 391, "Concentrated Liquid Isolation"],
   [83, 476, "Ancient Diluted Liquid Ire"],
   [150, 476, "Ancient Diluted Liquid Guilt"],
   [217, 476, "Ancient Diluted Liquid Greed"],
   [393, 476, "Ancient Liquid Disgust"],
   [460, 476, "Ancient Liquid Despair"],
   [528, 476, "Ancient Concentrated Liquid Fear"],
   [116, 543, "Ancient Liquid Paranoia"],
   [184, 543, "Ancient Liquid Envy"],
   [427, 543, "Ancient Concentrated Liquid Suffering"],
   [494, 543, "Ancient Concentrated Liquid Isolation"],
   [96, 631, "Potent Liquid Melancholy"],
   [165, 631, "Potent Liquid Ferocity"],
   [235, 631, "Potent Liquid Contempt"],
   [372, 631, "Ancient Potent Liquid Melancholy"],
   [441, 631, "Ancient Potent Liquid Ferocity"],
   [511, 631, "Ancient Potent Liquid Contempt"],
  ]},
 {tab:'Abyss',
  cols:[74, 130, 140, 196, 206, 239, 262, 272, 295, 305, 328, 338, 361, 369, 394, 404, 426, 461, 471, 527, 537, 593],
  rows:[182, 239, 283, 338, 349, 405, 415, 471, 481, 538, 547, 604, 646, 702],
  anchors:[349, 415, 481, 646, 702],
  keys:[206, 239, 272, 305, 361, 394, 404],
  slots:[
   [304, 182, "Kulemak's Invitation"],
   [304, 282, "Preserved Cranium"],
   [238, 349, "Gnawed Jawbone"],
   [304, 349, "Preserved Jawbone"],
   [370, 349, "Ancient Jawbone"],
   [205, 415, "Gnawed Collarbone"],
   [271, 415, "Preserved Collarbone"],
   [337, 415, "Ancient Collarbone"],
   [404, 415, "Altered Collarbone"],
   [238, 481, "Gnawed Rib"],
   [304, 481, "Preserved Rib"],
   [370, 481, "Ancient Rib"],
   [304, 547, "Preserved Vertebrae"],
   [73, 645, "Omen of Abyssal Echoes"],
   [139, 645, "Omen of the Sovereign"],
   [205, 645, "Omen of the Liege"],
   [271, 645, "Omen of the Blackblooded"],
   [337, 645, "Omen of Putrefaction"],
   [404, 645, "Omen of Light"],
   [470, 645, "Omen of Sinistral Necromancy"],
   [536, 645, "Omen of Dextral Necromancy"],
  ]},
]
// Thin raised slot rims form different arrangements in each tab. Project
// brightness to find candidate rows and columns, then verify each local edge.
function project({width:stride,height:h,data},w){
 const x=new Float32Array(w),y=new Float32Array(h)
 for(let j=0;j<h;j++){
  let s=0
  for(let i=0,p=4*j*stride;i<w;i++,p+=4){
   const v=Math.min(140,(data[p]+data[p+1])*.5)
   s+=v;x[i]+=v
  }
  y[j]=s
 }
 return [x,y]
}
function ridges(v,d){
 const a=new Float32Array(v.length)
 for(let i=d;i<v.length-d;i++)a[i]=Math.max(0,v[i]-(v[i-d]+v[i+d])*.5)/600
 return a
}
function peaks(a,threshold,n){
 const out=[]
 for(let i=1;i<a.length-1;i++)if(a[i]>threshold&&a[i]>a[i-1]&&a[i]>=a[i+1])out.push(i)
 return out.sort((i,j)=>a[j]-a[i]).slice(0,n)
}
function score(a,edges,off,k,cap){
 let s=0
 for(const e of edges){
  const at=e*k+off,i=Math.floor(at)
  if(i<0||i+1>=a.length)continue
  const v=a[i]+(at-i)*(a[i+1]-a[i])
  s+=Math.min(v/k,cap)
 }
 return s/edges.length
}
function positionScore(a,edges,off,k,cap,d){
 let best=0,pos=off
 for(let i=-d;i<=d;i++){
  const v=score(a,edges,off+i*.2,k,cap)
  if(v>best){best=v;pos=off+i*.2}
 }
 return [pos,best]
}
function fit(pic,w=pic.width){
 // The shortest complete grid (Fragments) spans 467 pixels at the reference scale.
 const h=pic.height,limit=Math.min(w/440,h/467,5)
 if(limit<.7)return null
 const [wide,tall]=project(pic,w)
 let best=null
 for(let d=2;d<=Math.max(2,Math.round(2*limit));d++){
  const x=ridges(wide,d),y=ridges(tall,d)
  const lo=d===2?.70:(d-.5)/2,hi=Math.min(limit,(d+.5)/2)
  const ys=peaks(y,9*lo,36),xs=peaks(x,4*lo,72)
  if(ys.length<4||xs.length<6)continue
  for(const g of grids){
   const {rows,cols,anchors,keys}=g
   let matches=[]
   for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){
    const delta=anchors[j]-anchors[i]
    if(delta<180)continue
    for(const p of ys)for(const q of ys){
     const k=(q-p)/delta
     if(k<lo-.005||k>hi+.005)continue
     const off=p-anchors[i]*k
     if(off+rows[0]*k<0||off+rows.at(-1)*k>h+1)continue
     const sy=score(y,rows,off,k,25)
     if(sy>=8)matches.push({sy,k,off})
    }
   }
   matches.sort((a,b)=>b.sy-a.sy)
   for(const {k,off,sy} of matches.slice(0,6)){
    for(const c of keys)for(const u of xs){
     const left=u-c*k
     if(left+cols[0]*k<0||left+cols.at(-1)*k>w+2)continue
     const sx=score(x,cols,left,k,12)
     if(sx<3.1)continue
     const quality=sy+2*sx
     if(!best||quality>best.quality)best={quality,g,x,y,left,off,k}
    }
   }
  }
 }
 if(!best)return null
 const {g,x,y,left,off,k}=best
 let quality=0,frame=null
 for(let i=-18;i<=18;i++){
  const s=k+i*.00025
  const [a,sx]=positionScore(x,g.cols,left+(k-s)*330,s,14,8)
  const [b,sy]=positionScore(y,g.rows,off+(k-s)*420,s,32,8)
  if(sx*2+sy>quality){quality=sx*2+sy;frame={x:a,y:b,k:s}}
 }
 return {g,frame}
}
// Measure contrast across the expected sides, independent of the internal art.
function border(pic,frame,slot){
 const {x,y,k}=frame,{width:w,height:h,data}=pic
 const [a,b,,sw=58,sh=58]=slot
 const l=Math.round(x+k*a),t=Math.round(y+k*b),r=Math.round(x+k*(a+sw-1)),bt=Math.round(y+k*(b+sh-1))
 const d=Math.max(2,Math.round(2*k)),pad=Math.max(2,Math.round(1.5*k))
 if(l<d+pad||r+d+pad>=w||t<d+pad||bt+d+pad>=h)return -1
 function edge(i,length,dx,dy){
  let mx=0
  for(let v=-pad;v<=pad;v++){
   let s=0,p=i+v*dy
   for(let j=0;j<length;j++,p+=dx)s+=data[p]+data[p+1]-(data[p-d*dy]+data[p-d*dy+1]+data[p+d*dy]+data[p+d*dy+1])*.5
   mx=Math.max(mx,s/(2*length))
  }
  return mx
 }
 const vals=[edge((w*t+l)*4,r-l,4,w*4),edge((w*bt+l)*4,r-l,4,w*4),edge((w*t+l)*4,bt-t,w*4,4),edge((w*t+r)*4,bt-t,w*4,4)]
 return vals.filter(n=>n>10).length
}
function isEmpty({width,data},frame,slot){
 const [a,b,,sw=58,sh=58]=slot
 const left=Math.round(frame.x+(a+6)*frame.k),right=Math.round(frame.x+(a+sw-6)*frame.k)
 const top=Math.round(frame.y+(b+6)*frame.k),bottom=Math.round(frame.y+(b+sh-6)*frame.k)
 let total=0,bright=0,count=0,squares=0,ink=0
 for(let y=top;y<bottom;y++){
  // Ritual group emblems extend a few pixels into the upper-left corner.
  const start=left+(y-top<6*frame.k?Math.ceil(6*frame.k):0)
  const numberEnd=4*(y*width+left+Math.ceil(18*frame.k))
  for(let p=(y*width+start)*4,end=(y*width+right)*4;p<end;p+=4){
   const r=data[p],g=data[p+1],b=data[p+2]
   // On dark 2×2 pieces a single white digit can be less than 0.4% of
   // the slot. Leave it for OCR even if its icon looks like a shadow.
   if(y-top<15*frame.k&&p<numberEnd&&Math.min(r,g,b)>140&&++ink>=4)return false
   total+=r+g+b;squares+=(r+g+b)**2;count++
   if(Math.max(r,g,b)>100)bright++
  }
 }
 return total>count*12&&total<count*75&&bright<count*.004&&squares/count-(total/count)**2>30
}
// The 2 × 2 Sac placeholder already has the outline of a Sac. Its dark
// ridges can survive the generic empty-slot test. Check the icon separately
// from the first 24 rows used for stack OCR, ignoring the frame as well.
// An inconclusive check must never create a positive or erase an older count.
function sacArt({width,data},frame,[a,b]){
 const {x,y,k}=frame
 const left=Math.round(x+(a+12)*k),right=Math.round(x+(a+99)*k)
 const top=Math.round(y+(b+25)*k),bottom=Math.round(y+(b+100)*k)
 const split=Math.round(y+(b+62)*k),area=(right-left)*(bottom-top)
 let neutral=0,bright=0,upper=0,lower=0
 for(let row=top;row<bottom;row++){
  for(let p=4*(row*width+left),end=4*(row*width+right);p<end;p+=4){
   const r=data[p],g=data[p+1],blue=data[p+2]
   const sum=r+g+blue
   if(sum>285)bright++
   if(sum>180&&Math.max(r,g,blue)-Math.min(r,g,blue)<38)neutral++
   // Require violet highlights in both halves as well as the silver body.
   // Isolated white text, a cursor, or a uniform slot tint cannot suffice.
   if(blue>=65&&blue-g>=12&&r-g>=4){
    if(row<split)upper++
    else lower++
   }
  }
 }
 return neutral>area*.025&&bright>area*.008&&upper>area*.002&&lower>area*.002
}
function scan(pic){
 // On a full game capture, inventory borders or bright HUD lines can crowd
 // every stash row out of the peak list. Retry on the left panel only. The
 // original pixel stride, rim checks and OCR thresholds stay the same.
 const result=readGrid(pic,fit(pic))
 if(result||pic.width<pic.height*1.1)return result
 for(const ratio of [.67,.83]){
  const panel=readGrid(pic,fit(pic,Math.ceil(pic.height*ratio)))
  if(panel)return panel
 }
 return null
}
function readGrid(pic,match){
 if(!match)return null
 const {g,frame}=match
 const edges=g.slots.map(slot=>border(pic,frame,slot))
 if(edges.filter(n=>n>=3).length<g.slots.length*.72)return null
 const q={},unreadable=[]
 for(const [i,slot] of g.slots.entries()){
  const [x,y,name]=slot
  const sac=name==='Breachlord Sac'
  if(edges[i]<(sac?3:2)){unreadable.push(name);continue}
  if(isEmpty(pic,frame,slot)){q[name]=0;continue}
  if(sac&&!sacArt(pic,frame,slot)){unreadable.push(name);continue}
  const count=CurrencyScanner.recognize(pic,frame,x,y)
  if(count!==null)q[name]=count
  else unreadable.push(name)
 }
 if(Object.keys(q).length<g.slots.length*.55)return null
 return {tab:g.tab,q,unreadable}
}
return {scan,tabs:grids.map(g=>g.tab),counts:Object.fromEntries(grids.map(g=>[g.tab,g.slots.length])),names:grids.flatMap(g=>g.slots.map(s=>s[2]))}
})()
