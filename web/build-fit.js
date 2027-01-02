'use strict'
// Everything in this file runs locally. No page scraping, profile requests or game credentials.
const BuildFit=(()=>{
const urlOf=input=>{
 let raw=String(input||'').trim()
 if(!raw)return ''
 if(raw.length>3072)throw Error('Please use a shorter profile URL.')
 let u
 try{u=new URL(/^https?:/i.test(raw)?raw:'https://'+raw)}catch{}
 const host=u?.hostname.toLowerCase().replace(/^www\./,'')
 const path=u?.pathname||''
 const isBuild=/^\/poe2\/(profile\/[^/]+(?:\/[^/]+)?\/character\/[^/]+|builds\/[^/]+\/character\/[^/]+\/[^/]+|pob\/[A-Za-z0-9_-]+|character\/[^/]+\/[^/]+)\/?$/i
 const isShort=/^\/(pob|pob2)\/[A-Za-z0-9_-]+\/?$/i
 if(!u||u.protocol!=='https:'||u.port||u.username||u.password||
 !((host==='poe.ninja'&&(isBuild.test(path)||/^\/pob2\/[\w-]+\/?$/.test(path)))||(host==='poe2.ninja'&&(isBuild.test('/poe2'+path)||isShort.test(path)))))throw Error('Use a poe.ninja PoE 2 character page or PoB share link. Open the individual character first.')
 u.hash=''; u.search=''; return u.href
}
const compact=v=>{
 if(v==null||v==='')return undefined
 let m=String(v).trim().replace(/,/g,'').match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*([kmb]?)%?$/i)
 if(!m)return undefined
 let n=+m[1]*({'':1,k:1e3,m:1e6,b:1e9}[m[2].toLowerCase()])
 return isFinite(n)&&Math.abs(n)<=1e14?n:undefined
}
const clean=s=>{
 let out={}
 for(let [k,v] of Object.entries(s)){
  if(v==null||v==='')continue
  if(k==='className'||k==='skill'){
   let label=String(v).replace(/[^\p{L}\p{N} '‘’.-]/gu,'').trim().slice(0,54)
   if(label&&label!=='None')out[k]=label
  }else if(Number.isFinite(v)){
   const limits={level:[1,100],fire:[-200,100],cold:[-200,100],lightning:[-200,100],chaos:[-200,100],crit:[0,100],move:[-100,1500],life:[1,1e7],es:[0,1e7],dps:[1,1e14],ehp:[1,1e10]}
   if(limits[k]&&v>=limits[k][0]&&v<=limits[k][1])out[k]=v
  }
 }
 if(!Object.keys(out).some(k=>typeof out[k]==='number'))throw Error('No usable build stats found. Copy the full PoB 2 export or the visible stats, or choose playstyle options below.')
 return out
}
function fromText(raw){
 const text=raw.replaceAll('\u00a0',' ').replace(/[ \t]+/g,' ')
 const find=names=>{
  for(const name of names){
   let m=text.match(new RegExp('(?:^|[\\s|])'+name+'\\s*[:=]?\\s*([+-]?[0-9][0-9,]*(?:\\.\\d+)?[KMB]?)(?:%|\\s|$)','i'))
   if(m)return compact(m[1])
  }
 }
 const res=s=>find([s+' Resistance',s+' Resist',s+' Res',s+' Res\\.'])
 const level=find(['Level','Lvl'])
 const skill=text.match(/(?:^|\n)(?:Main Skill|Primary Skill)\s*:?\s*([^\r\n]{2,50})/i)?.[1]
 return clean({level,skill,life:find(['Life','Maximum Life']),es:find(['Energy Shield','ES']),ehp:find(['Effective Hit Pool','EHP']),fire:res('Fire'),cold:res('Cold'),lightning:res('Lightning'),chaos:res('Chaos'),crit:find(['Critical Hit Chance','Crit Chance']),move:find(['Movement Speed Modifier','Movement Speed','Move Speed']),dps:find(['Full DPS','Combined DPS','Total DPS','DPS'])})
}
function fromXML(raw){
 if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('External declarations are not supported.')
 const doc=new DOMParser().parseFromString(raw,'application/xml')
 const build=doc.querySelector('Build')
 if(!build||doc.querySelector('parsererror')||doc.documentElement.localName!=='PathOfBuilding2')throw Error('Use a Path of Building 2 export for PoE 2.')
 let stats=new Map([...build.querySelectorAll('PlayerStat')].map(el=>[el.getAttribute('stat'),compact(el.getAttribute('value'))]))
 const get=(...keys)=>keys.map(k=>stats.get(k)).find(v=>v!=null)
 const speed=get('EffectiveMovementSpeedMod','MovementSpeedMod')
 const skills=doc.querySelector('Skills'),active=skills?.getAttribute('activeSkillSet')
 const set=[...(skills?.querySelectorAll('SkillSet')||[])].find(x=>x.getAttribute('id')===active)||skills?.querySelector('SkillSet')||skills
 let group=set?.querySelectorAll('Skill')?.[Number(build.getAttribute('mainSocketGroup')||1)-1]
 let skill=group?.querySelector('Gem')?.getAttribute('nameSpec')||group?.getAttribute('label')
 const asc=build.getAttribute('ascendClassName')
 return clean({
  level:compact(build.getAttribute('level')),className:asc&&asc!=='None'?asc:build.getAttribute('className'),skill,
  life:get('Life','LifeUnreserved'),es:get('EnergyShield'),ehp:get('TotalEHP','EffectiveHitPool'),
  fire:get('FireResist'),cold:get('ColdResist'),lightning:get('LightningResist'),chaos:get('ChaosResist'),
  crit:get('CritChance','CritChanceEffective'),move:speed!=null&&speed>=0&&speed<=10?Math.round((speed-1)*100):undefined,
  dps:['FullDPS','CombinedDPS','TotalDPS','TotalDotDPS'].map(x=>get(x)).find(n=>n>0)
 })
}
async function parse(raw){
 raw=raw.trim()
 if(raw.length>2200000)throw Error('Paste a PoB code or a build summary under 2.2 MB.')
 if(!raw)throw Error('Paste a build export first.')
 if(raw.startsWith('<'))return fromXML(raw)
 let code=raw.replace(/\s+/g,'')
 if(/^https?:\/\//i.test(raw)&&!/[\n\r]/.test(raw))throw Error('Paste the link in the address box above. This box takes the PoB 2 code or copied stats.')
 if(!/^[a-z0-9+/_-]{50,}={0,2}$/i.test(code))return fromText(raw)
 if(!globalThis.DecompressionStream)throw Error('This browser cannot decode a PoB export. Paste visible stats instead.')
 let xml
 try{
  let gz=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
  const reader=new Blob([gz]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  const decode=new TextDecoder()
  xml=''
  while(true){
   let {value,done}=await reader.read()
   if(done)break
   xml+=decode.decode(value,{stream:true})
   if(xml.length>8000000){await reader.cancel();throw Error('Large XML')}
  }
  xml+=decode.decode()
 }catch{throw Error('Unable to decode that code. Copy the whole PoB 2 export or paste readable stats.')}
 return fromXML(xml)
}
const labels={level:'Level',className:'Class',skill:'Skill',move:'Move speed',life:'Life',es:'Energy shield',fire:'Fire res',cold:'Cold res',lightning:'Lightning res',chaos:'Chaos res',crit:'Crit chance',ehp:'Effective HP',dps:'DPS'}
function evaluate(cfg={}){
 let s=cfg.stats||{},exp=cfg.pace||'auto',damage=cfg.boss||'auto',safe=cfg.safety||'auto'
 let values={'abyss-cleansed':2,'abyss-mirrors':2,mainland:3,rares:10,boxes:8,abyss:7,breach:6,lineage:5,hideouts:4,castle:3}
 let flags=[],reasons=[],avoid=[]
 let pace=exp!=='auto'?exp:s.move>=45?'fast':s.move!=null&&s.move<20?'slow':'auto'
 let boss=damage!=='auto'?damage:s.dps>=1000000?'fast':'auto'
 let gaps=['fire','cold','lightning'].filter(k=>s[k]!=null&&s[k]<75)
 let danger=safe==='fragile'||safe==='auto'&&(gaps.length>0||s.level<80)
 if(gaps.length)avoid.push('Under 75% '+gaps.join(' / ')+' resistance in the export. Avoid matching extra damage, penetration and lowered maximum resistances.')
 if(s.chaos!=null&&s.chaos<30&&s.life!==1)avoid.push('Low displayed chaos resistance. Avoid extra chaos and poison rolls unless immune.')
 if(s.crit>=50)avoid.push('Critical hits matter here. Avoid reduced extra damage from critical hits.')
 if(s.es>0&&s.es>(s.life||0))avoid.push('Energy shield is a major part of the pool. Skip less life and energy shield recovery.')
 if(pace==='fast'){
  values.breach+=9;values.rares+=2
  reasons.push(exp==='auto'?'High movement speed favours Breach coverage.':'Fast clearing favours Breach waves.')
 }else if(pace==='slow'){
  values.boxes+=7;values.breach-=5;values.lineage+=2
  reasons.push('A steady pace favours controlled detonations over timed waves.')
 }
 if(boss==='fast'){
  values.lineage+=12;values.castle+=9
  reasons.push(damage==='auto'?'High exported DPS suggests a boss test. Confirm it against a real boss.':'Quick boss kills favour Anomalies and castle runs.')
 }else if(boss==='slow'){
  values.lineage-=12;values.castle-=12;values.boxes+=4;values.abyss+=2
  reasons.push('Long boss fights favour pack and box rewards.')
 }
 if(safe==='strong'){values['abyss-cleansed']+=5;values['abyss-mirrors']+=pace==='fast'?7:3;values.abyss+=7;reasons.push('Reliable sustain favours repeated Abyss encounters.')}
 if(danger){
  values.hideouts+=25;values.lineage-=19;values.castle-=19;values.rares-=4;values.abyss-=7
  reasons.push('Try white T15s for travel once you can finish them reliably.')
  flags.push('Use fewer modifiers on a T15. Save costly tablets until the map is safe.')
 }
 if(cfg.focus==='packs'){values.rares+=16;values.breach+=16;values.abyss+=16}
 if(cfg.focus==='keys')values.boxes+=60
 if(cfg.focus==='boss'){values.lineage+=30;values.castle+=30}
 if(cfg.focus==='explore')values.mainland+=80
 if(cfg.focus==='beacon')values.hideouts+=60
 if(cfg.funds==='low'){values.hideouts+=9;values.rares+=2;values.castle-=4;values.lineage-=4;flags.push('Keep the first required roll and skip optional tablets. Use the broader trade link to compare cost.')}
 const sorted=ROUTES.slice().sort((a,b)=>values[b.id]-values[a.id])
 return {sorted,flags,reasons,avoid,danger}
}
return {urlOf,parse,labels,evaluate,fromText,fromXML}
})()

