'use strict'
// Local recognition of the PoE 2 Currency tab. No game access, network or file writes.
const CurrencyScanner=(()=>{
// Match the repeating bright rims of the Currency tab. Works with or without the
// stash header, gold outer frame, empty slots or unrelated UI around the panel.
function locateCurrency({data, width:w, height:h}) {
  const limit = Math.min(w / 596, h / 452, 5);
  if (limit < .55 || !data || data.length < w*h*4) return null;

  // Pixel centres of horizontal and vertical slot edges in the 650x756 UI.
  const rows = [146.6,203.2,213.8,270.5,281.5,301.6,338,348.8,358.5,369,416.5,473,544.6,601,609,619,675.3,679.6,736.4];
  const cols = [34.7,91.3,95.5,152,156.1,213.2,237,291,305,372,429,440.3,507,564,574.6,631.5];
  // Project capped brightness onto both axes to reduce the effect of bright
  // icons and lettering. The whole-screen pass finds the tab, then a local
  // pass excludes most of the surrounding UI for subpixel registration.
  function project(x0, x1, y0, y1) {
    const X = new Float32Array(w), Y = new Float32Array(h);
    x0 = Math.max(0, Math.round(x0)); x1 = Math.min(w, Math.round(x1));
    y0 = Math.max(0, Math.round(y0)); y1 = Math.min(h, Math.round(y1));
    for(let y=y0; y<y1; y++) {
      let s=0;
      for(let x=x0, i=4*(y*w+x0); x<x1; x++, i+=4) {
        const v=Math.min(125, (data[i]+data[i+1])*.5);
        s+=v; X[x]+=v;
      }
      Y[y]=s;
    }
    return [X,Y];
  }
  function ridges(A, d, length) {
    const R = new Float32Array(A.length);
    for(let i=d; i<A.length-d; i++)
      R[i]=Math.max(0, (A[i]-.5*(A[i-d]+A[i+d]))/length);
    return R;
  }
  function at(P,t) {
    const i=Math.floor(t);
    return i<0 || i+1>=P.length ? 0 : P[i]+(t-i)*(P[i+1]-P[i]);
  }
  function peaks(P, min, end, take) {
    const p=[];
    for(let i=1;i<end;i++)
      if(P[i]>min && P[i]>P[i-1] && P[i]>=P[i+1]) p.push(i);
    return p.sort((a,b)=>P[b]-P[a]).slice(0,take);
  }
  function score(P,offset,k,edges) {
    let sum=0;
    for(const e of edges) sum+=Math.min(20,at(P,offset+e*k)/k);
    return sum/edges.length;
  }
  const [wide,tall]=project(0,w,0,h);
  let best=null;
  // First solve y and scale jointly. Derive x from the same scale.
  for(let d=2; d<=Math.max(2,Math.round(2*limit)); d++) {
    const lo=d===2 ? .55 : (d-.5)/2, hi=Math.min(limit,(d+.5)/2);
    const Y=ridges(tall,d,615), X=ridges(wide,d,475);
    const ys=peaks(Y,12*lo,Math.ceil(h-451*lo),22);
    const xs=peaks(X,6*lo,Math.ceil(w-595*lo),48);
    if(!ys.length || !xs.length) continue;
    for(let k=lo; k<=hi+.00001; k+=.002) {
      let sy=0, y=0;
      for(const p of ys) {
        const t=p-rows[0]*k;
        if(t+599*k>h+2) continue;
        const v=score(Y,t,k,rows);
        if(v>sy) {sy=v; y=t;}
      }
      if(sy<6) continue;
      let sx=0, x=0;
      for(const p of xs) {
        const t=p-cols[0]*k;
        if(t+631*k>w+3) continue;
        const v=score(X,t,k,cols);
        if(v>sx) {sx=v; x=t;}
      }
      if(sx>=5 && (!best || sx+sy>best.quality)) best={x,y,k,quality:sx+sy};
    }
  }
  if(!best) return null;
  const {x,y,k}=best;
  const [subX,subY]=project(x+25*k,x+640*k,y+137*k,y+610*k);
  const d=Math.max(2,Math.round(2*k));
  const X=ridges(subX,d,473), Y=ridges(subY,d,615);
  let result=null, quality=0;
  // Use unsaturated line centres for final fitting, skipping weak and
  // truncated lines. Header, custom slots and panel border aren't required.
  function fit(P,start,k0,edges) {
    let index=0, max=0;
    for(let i=-10;i<=10;i++) {
      const offset=start+i*.25;
      let sum=0;
      for(const e of edges) sum+=Math.min(40,at(P,offset+k0*e)/k0);
      if(sum>max) {index=offset; max=sum;}
    }
    return {index,score:max/edges.length};
  }
  // The three tier columns repeat at 60.8 px. On busy full-screen
  // captures recheck neighbouring alignments using only the tab's rows.
  let start=x;
  for (const left of [x-60.8*k,x+60.8*k,x-121.6*k,x+121.6*k]) {
    if (left+34*k<0 || left+631*k>w) continue;
    if (fit(X,left,k,cols).score > fit(X,start,k,cols).score) start=left;
  }
  for(let j=-16;j<=16;j++) {
    const k0=k+j*.00025;
    const ax=fit(X,start,k0,cols), ay=fit(Y,y,k0,rows);
    if(ax.score<7 || ay.score<9 || ax.score+ay.score<=quality) continue;
    result={x:ax.index,y:ay.index,k:k0}; quality=ax.score+ay.score;
  }
  if (!result) return null;
  // Avoid mistaking the second row for the first when a crop cuts off the top.
  function rim(x1,x2,y) {
    const a=Math.round(result.x+x1*result.k), b=Math.round(result.x+x2*result.k);
    const t=Math.round(result.y+y*result.k);
    const d=Math.max(2,Math.round(2.4*result.k));
    let r=0;
    for(let j=t-d;j<=t+d;j++) {
      if(j-d<0 || j+d>=h)continue;
      let sum=0;
      for(let i=(j*w+a)*4;i<(j*w+b)*4;i+=4)
         sum+=data[i]-.5*(data[i-d*w*4]+data[i+d*w*4]);
      r=Math.max(r,sum/(b-a));
    }
    return r;
  }
  const first = rim(35,213,146.6), last = rim(453,631,146.6);
  if(Math.min(first,last) < Math.max(20,.5*Math.max(first,last))) return null;
  if(rim(202,463,544.6)<20 || rim(440,631,301.6)<16) return null;
  return result;
}

const layout=[
 [34, 146, "Orb of Transmutation", "45724859e7be345248248369113457123113"],
 [94, 146, "Greater Orb of Transmutation", "45724759e7bf33524725858a113457123556"],
 [155, 146, "Perfect Orb of Transmutation", "45724859e7bf34524835968a213457344666"],
 [34, 213, "Orb of Augmentation", "8cf58c69c2354587ae468225002235234224"],
 [94, 213, "Greater Orb of Augmentation", "8be59d79d3463577ae569457012235234667"],
 [155, 213, "Perfect Orb of Augmentation", "8be59d69c3364577ae569567112335345667"],
 [34, 281, "Regal Orb", "68c78a98597568c78b875764125113543433"],
 [94, 281, "Greater Regal Orb", "68b68a98697567b68c876876224123543766"],
 [155, 281, "Perfect Regal Orb", "68b78a98697568b68c876876224223554666"],
 [34, 349, "Exalted Orb", "987764764a96544433654875223444554112"],
 [94, 349, "Greater Exalted Orb", "887764764a96544433653876213444655445"],
 [155, 349, "Perfect Exalted Orb", "987764764a96544433654887223444655555"],
 [34, 416, "Chaos Orb", "544654985986333543985765112433654223"],
 [94, 416, "Greater Chaos Orb", "444654a85986333543985886112433654666"],
 [155, 416, "Perfect Chaos Orb", "221221221322221211221332211221221221"],
 [236, 146, "Orb of Alchemy", "433975b96987444654764543112445444222"],
 [303, 146, "Vaal Orb", "c75a32e64f75733611721832524733733733"],
 [371, 146, "Orb of Annulment", "9abbbcbbd779345effcde5570025579ab224"],
 [236, 213, "Orb of Chance", "432975cb9655532865dca323112765655113"],
 [303, 213, "Fracturing Orb", "211222222211111211111111111111111111"],
 [371, 213, "Divine Orb", "778a98976656223caa875545113656544112"],
 [270, 281, "Mirror of Kalandra", "321333333322221322222211211221221210"],
 [337, 281, "Hinekora's Lock", "211221211211211211111211211211211211"],
 [454, 146, "Lesser Jeweller's Orb", "644975864222323432432334002112323012"],
 [514, 146, "Greater Jeweller's Orb", "655a86864777433432533545423422534113"],
 [574, 146, "Perfect Jeweller's Orb", "765864c95877644533654444112211322322"],
 [574, 213, "Artificer's Orb", "9999a9332111344454111222344222222112"],
 [439, 301, "Arcanist's Etcher", "002334334112224334112003345113002002"],
 [506, 301, "Armourer's Scrap", "444433555666444332443444113223222112"],
 [574, 301, "Blacksmith's Whetstone", "324888776113989766113112bba333002002"],
 [506, 369, "Glassblower's Bauble", "4766a97868874478895767a7113657334565"],
 [574, 369, "Gemcutter's Prism", "434653554666444554467767213444677323"],
 [574, 456, "Scroll of Wisdom", "102866644423434654112633545112002102"],
 [204, 544, "Transmutation Shard", "33558c47c136667568259236223444345114"],
 [271, 544, "Regal Shard", "11455787787645944666632356a124113002"],
 [338, 544, "Chance Shard", "434db8986777655a98654445544544323002"],
 [405, 544, "Artificer's Shard", "111111111111111111111111111111111111"],
 [123.0, 618, "Scarlet Hide", "323733422223423b54533113323323113002"],
 [183.5, 618, "Sanguar Thread", "523a33822312212543422102102112112102"],
 [244.0, 618, "Vermilion Gold", "212633b75654212532843112102223212002"],
 [304.5, 618, "Sanguar Resin", "a86963743422967733733744434534524102"],
 [365.0, 618, "Crimson Iron", "412954843322212532422213102213213002"],
 [425.5, 618, "Cryptic Key", "002223224002334554113003113333002003"],
 [486.0, 618, "Bloodvial of Sevira", "002534623102002302822322002102211434"]
]
const prototypes=[[9, "00000000000000000020038600000bfcff400af002fe00f8050bf22f60006f66f60100f54f80704f40fc0208f00cf500f9000efde900100250000530000320"], [5, "0000000000004405dfc054ed000ed000dd000dd000dd000dd000dd000dd00000000000"], [7, "0000000000000000795002fbbfc02d00cf00000bf00000dc00004f40000f80000cc0000c800006fffff700000000000000"], [7, "0000000000000003893006fbbf805b00ee00000ec0000cd00006ed800000cf200009f50000cf20004fc039bf9002650000"], [8, "000000000000000000000a000000ff00000adf00004daf0000d5af0005d0af000e60af006fddffda4abadf930000af000000bf0000003600"], [7, "0000000000000003565600dfffc00d000000e000040fee8000009fb00000df00180af62200cf00004fa006bea000450001"], [8, "000000001003cd90007fa68a00fa000009f000000dd6ba500ee75cf50fd000fd0dd040dc0cf000cb06f900f600bfce900000500000000002"], [7, "0000000000000046666606fffff500559e00000e800006f00000ca05002f20000bc00000f600008e00000e900000600000"], [8, "00000000006ce90006f72ed00de006f00cf408b003ffbb00005ffc0005f2cfe00d900cf80f6000fb0fa008f203feee800004400000000000"], [8, "00000000000000000005a50000ebbfa00bc00bf20fb005f90fb000fc0fd000fd09fca9fb004b80fa000009f300000ed00dbaff00008a8000"]]
// Compare the anti-aliased stack font to stroke masks. Match the entire
// glyph and its dark outline so bright highlights on an orb are ignored.
const glyphs=prototypes.map(([w,s],n)=>{
 const tpl=Array.from(s,x=>parseInt(x,16));
 return {tpl,w,n,norm:Math.sqrt(tpl.reduce((s,a)=>s+a*a,0))}
})
function readCount(pic,box,x0,y0){
 const {width:w,height:h,data}=pic,{x,y,k}=box
 const lum=new Float32Array(58*24)
 // Bilinear interpolation allows the scan to follow resized UI elements.
 for(let j=0;j<24;j++){
  const v=y+(y0+j+.5)*k-.5,top=Math.floor(v),b=v-top
  for(let i=0;i<58;i++){
   const u=x+(x0+i+.5)*k-.5,left=Math.floor(u),a=u-left
   let px=4*(top*w+left)
   const channel=d=>(1-b)*(data[px+d]*(1-a)+data[px+d+4]*a)+b*(data[px+d+4*w]*(1-a)+data[px+d+4*w+4]*a)
   const r=channel(0),g=channel(1),bl=channel(2)
   lum[j*58+i]=Math.max(0,(r+g+bl)/3-.55*(Math.max(r,g,bl)-Math.min(r,g,bl))-70)
  }
 }
 const bestAt=(xx,yy,first)=>{
  const candidates=[]
  for(const {tpl,w:gw,n,norm} of glyphs){
   let best={n,sim:0}
   for(let j=yy-(first?3:1);j<=yy+(first?3:1);j++)for(let i=xx-(first?3:1);i<=xx+(first?2:1);i++){
    if(j<0||j>10||i+gw>58)continue
    let dot=0,mag=0,q=0
    for(let y=0;y<14;y++){
     let p=(j+y)*58+i
     for(let x=0;x<gw;x++){
      let a=lum[p+x]
      dot+=tpl[q++]*a;mag+=a*a
     }
    }
    let sim=dot/(norm*Math.sqrt(mag+1))
    if(sim>best.sim)best={n,sim,x:i,y:j,next:i+gw,energy:Math.sqrt(mag/gw/14)}
   }
   candidates.push(best)
  }
  candidates.sort((a,b)=>b.sim-a.sim)
  const best=candidates[0]
  best.gap=best.sim-candidates[1].sim
  return best
 }
 let hits=[],end
 for(let i=0;i<7;i++){
  const prev=hits.at(-1)
  end=bestAt(prev?.next??9,hits[0]?.y??6,i===0)
  if(end.sim<.81||end.energy<40)break
  hits.push(end)
 }
 return {value:hits.map(t=>t.n).join(''),hits,end}
}
function recognize(pic,frame,x,y){
 const candidates=new Map()
 for(let [dx,dy] of [[0,0],[.37,0],[0,.37],[.37,.37]]){
  const {hits,end,value}=readCount(pic,frame,x+dx,y+dy)
  if(!value||value.startsWith('0')||hits.length>=7||end.sim>.79&&end.energy>33)continue
  const min=Math.min(...hits.map(h=>h.sim))
  if(hits.some(h=>h.gap<.02||h.energy<40))continue
  const record=candidates.get(value)||{score:0,n:0,value}
  record.n++
  record.score=Math.max(min,record.score)
  candidates.set(value,record)
  if(!dx&&!dy&&min>.9&&end.sim<.74&&hits.every(h=>h.gap>.07))return +value
 }
 const sorted=[...candidates.values()].sort((a,b)=>b.score+.015*b.n-(a.score+.015*a.n))
 const a=sorted[0]
 if(!a||a.score<.825||a.n<2&&a.score<.86||sorted.some(b=>b.value.startsWith(a.value)&&b.value!==a.value&&b.score>=.82))return null
 if(sorted[1]&&sorted[1].score>a.score-.035&&sorted[1].n>=a.n)return null
 return +a.value
}
// 4 by 3 averaged colour cells under the label. The quantities never enter
// this descriptor. The fixed grid has known positions. Loose items can move.
function descriptor({data,width,height},box,x,y){
 const s=[]
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const u=x+6+i*11,v=y+22+j*10
  const left=Math.round(box.x+u*box.k),top=Math.round(box.y+v*box.k)
  const right=Math.round(box.x+(u+11)*box.k),bottom=Math.round(box.y+(v+10)*box.k)
  if(left<0||right>width||top<0||bottom>height)return null
  let r=0,g=0,b=0
  for(let yy=top;yy<bottom;yy++){
   for(let p=(yy*width+left)*4,end=p+(right-left)*4;p<end;p+=4){
    r+=data[p];g+=data[p+1];b+=data[p+2]
   }
  }
  const area=(right-left)*(bottom-top)
  s.push(r/area,g/area,b/area)
 }
 return s
}
const distance=(a,b)=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length)
const pattern=s=>Array.from(s,t=>12*parseInt(t,16))
const positions=layout.slice(0,37).map(([x,y,name,s])=>({x,y,name,sig:pattern(s)}))
const movable=layout.slice(37).filter(p=>p[2]).map(([,,name,s])=>({name,sig:pattern(s)}))
// A detail screenshot containing just the seven-by-two flexible slots is a
// partial Currency observation. Fit both pairs of edges and all seven columns.
// At least one independently recognized item is required to accept a crop.
function locateLoose({width:w,height:h,data}){
 if(w<300||w>2400||w/h<2.35||w/h>4.1)return null
 const X=new Float32Array(w),Y=new Float32Array(h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const p=4*(w*j+i),v=Math.min(142,(data[p]+data[p+1])*.5)
  X[i]+=v/h;Y[j]+=v/w
 }
 const d=Math.max(2,Math.round(w/225))
 function peaks(s){
  const peaks=[]
  for(let i=d;i<s.length-d;i++){
   const score=s[i]-.5*(s[i-d]+s[i+d])
   if(score>10&&s[i]>=s[i-1]&&s[i]>s[i+1])peaks.push({i,score:Math.min(score,48)})
  }
  return peaks
 }
 const xs=peaks(X),ys=peaks(Y)
 let best=null
 for(let l of xs)for(let r of xs){
  const k=(r.i-l.i)/420.7
  if(k<.7||k*420<w*.73||k*114>h)continue
  const find=(s,v)=>s.reduce((mx,p)=>Math.max(mx,p.score-Math.abs(p.i-v)*24/Math.max(k,1)),0)
  let score=0
  for(let i=0;i<7;i++){
   const x=l.i+i*60.75*k
   score+=find(xs,x)+find(xs,x+56.2*k)
  }
  if(score<195)continue
  for(let top of ys){
   const t=top.i
   if(t+115*k>=h)continue
   let edges=[0,56.3,60.7,117.1].map(p=>find(ys,t+p*k))
   if(edges.filter(z=>z>10).length<3)continue
   const quality=score+edges.reduce((a,b)=>a+b)
   if(!best||quality>best.quality)best={x:l.i-123*k,y:t-619*k,k,quality}
  }
 }
 return best
}

function scan(pic){
 const fullBox=locateCurrency(pic)
 const box=fullBox||locateLoose(pic)
 if(!box||box.k<.70)return null
 const q={},unreadable=[],unknown=[]
 if(fullBox){
 let matched=0
 const fixed=positions.map(({x,y,name,sig})=>{
  const s=descriptor(pic,box,x,y)
  if(!s)return null
  const d=distance(s,sig)
  if(d<15)matched++
  // Empty currency slots show a faint brown embossed icon. Empty custom
  // slots are even darker. A darkened panel alone is not sufficient.
  const mean=s.reduce((a,b)=>a+b)/s.length
  const blank=mean<25&&Math.max(...s)<42&&Math.min(...s)>2
  return {x,y,name,d,blank,expectsEmpty:Math.max(...sig)<43}
 })
 if(matched<9||fixed.some(s=>!s))return null
 for(const {x,y,name,d,blank,expectsEmpty} of fixed){
  let count=recognize(pic,box,x,y)
  if(blank&&count===null){
   if(expectsEmpty&&d>10)unreadable.push(name)
   else q[name]=0
  }else if(count===null||!expectsEmpty&&d>21||blank)unreadable.push(name)
  else q[name]=count
 }
 if(Object.keys(q).length<16)return null
 }
 let complete=0
 const bad=new Set()
 for(let row=0;row<2;row++)for(let col=0;col<7;col++){
  const x=123+60.5*col,y=618+60.6*row
  const s=descriptor(pic,box,x,y)
  if(!s)continue
  complete++
  if(Math.max(...s)<20)continue
  const [m,runner]=movable.map(o=>({name:o.name,d:distance(s,o.sig)})).sort((a,b)=>a.d-b.d)
  const count=recognize(pic,box,x,y)
  if(!m||m.d>9||runner&&runner.d-m.d<2.2){
   unknown.push({row:row+1,col:col+1,count})
  }else if(count===null){
   unreadable.push(m.name);bad.add(m.name)
  }else q[m.name]=(q[m.name]||0)+count
 }
 // Never record a partial stack total if another matching slot was obscured.
 for(const name of bad)delete q[name]
 if(complete<14)for(const m of movable)delete q[m.name]
 if(!fullBox&&!Object.keys(q).length)return null
 // Zeroes require a complete, unambiguous view of both flexible rows.
 if(complete===14&&!unknown.length&&!bad.size)for(const {name} of movable)q[name]??=0
 return {q,unreadable,unknown,full:complete===14,detail:!fullBox,box}
}
return {scan,recognize,glyphs,looseNames:movable.map(o=>o.name)}
})()
