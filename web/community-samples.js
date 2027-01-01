'use strict'
// Read only numeric counts for the exact baskets modelled by Ledger. Author,
// patch, location and tablet checks protect against a page being repurposed.
// No links, markup, rates or text from the page are retained in a sample.
const CommunitySamples=(()=>{
 const bounds={
  city:{maps:40,loot:{'Divine Orb':177,'Chaos Orb':555,'Greater Chaos Orb':78,'Perfect Chaos Orb':6,
   'Exalted Orb':1880,'Greater Exalted Orb':94,'Perfect Exalted Orb':7,'Orb of Annulment':54,
   'Expedition Logbook':43,'Perfect Orb of Augmentation':25,'Uncut Skill Gem (Level 20)':1}},
  hive:{maps:50,loot:{'Divine Orb':38,'Chaos Orb':228,'Exalted Orb':438,"Perfect Jeweller's Orb":9,
   'Greater Chaos Orb':5,'Greater Exalted Orb':23,'Orb of Chance':13,'Orb of Annulment':4,
   'Perfect Exalted Orb':3,'Perfect Orb of Augmentation':8,'Perfect Orb of Transmutation':9,
   'Essence of the Breach':12,'Perfect Essence of Battle':6,'Ornate Wombgift':43,'Revelatory Wombgift':6},
   bosses:{'Breachlord Sac':8,"Esh's Prowess":1,"Breachlord's Amalgam":1}},
  abyss:{maps:100,loot:{'Divine Orb':31,'Omen of Light':9,'Omen of Abyssal Echoes':29,
   'Omen of Sinistral Necromancy':15,'Omen of Dextral Necromancy':13,'Omen of Putrefaction':8,
   'Omen of the Sovereign':2,'Chaos Orb':465,'Greater Chaos Orb':3,'Perfect Exalted Orb':1,
   'Greater Exalted Orb':21,'Exalted Orb':21,'Fracturing Orb':3,'Orb of Annulment':9,"Perfect Jeweller's Orb":4}}
 }
 const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 function validate(key,value){
  if(!own(bounds,key)||!record(value))return null
  const ref=bounds[key],maps=value.maps
  // Allow extensions of the same test, but never shrink its evidence base.
  // Large shifts require a fresh guide review rather than a silent rebase.
  if(!Number.isInteger(maps)||maps<ref.maps||maps>ref.maps*10)return null
  const out={maps}
  for(const kind of ['loot','bosses']){
   const items=value[kind],base=ref[kind]
   if(!base){if(items!=null)return null;continue}
   if(!record(items)||Object.keys(items).length!==Object.keys(base).length)return null
   out[kind]={}
   for(const [name,n] of Object.entries(base)){
    const qty=items[name],expected=n*maps/ref.maps
    if(!own(items,name)||!Number.isSafeInteger(qty)||qty<=0||qty>Math.ceil(expected*3)||qty<Math.floor(expected/3))return null
    out[kind][name]=qty
   }
  }
  return out
 }
 const norm=s=>s.replace(/&(?:nbsp|#160|#xa0|thinsp);/gi,' ')
  .replace(/&(?:apos|#0*39|#x0*27|#8217|rsquo);|[’‘]/gi,"'")
  .replace(/&(?:times|#215|#xd7);/gi,'×').replace(/[\s\u200B]+/g,' ').trim()
 // Tokenise bounded HTML without loading it into a document. Skip scripts
 // and comments even when they contain valid-looking copies of a table.
 function read(html){
  const pattern=/<(!--|\/?[a-z][a-z0-9:-]*\b)/gi,parts=[],tables=[]
  let p=0,m,table=null,row=null,cell=null,tokens=0
  while((m=pattern.exec(html))){
   if(++tokens>90000)return null
   const name=m[1].toLowerCase(),gap=html.slice(p,m.index)
   parts.push(gap)
   if(cell!==null)cell+=gap
   if(name==='!--'){
    const end=html.indexOf('-->',pattern.lastIndex)
    if(end<0)return null
    p=pattern.lastIndex=end+3
    continue
   }
   const end=html.indexOf('>',pattern.lastIndex)
   if(end<0)return null
   p=pattern.lastIndex=end+1
   if(/^(script|style|noscript|template|textarea|iframe|object|svg)$/.test(name)){
    const close=new RegExp('</'+name+'\\s*>','ig')
    close.lastIndex=p
    if(!close.exec(html))return null
    p=pattern.lastIndex=close.lastIndex
    continue
   }
   parts.push(' ')
   if(cell!==null)cell+=' '
   if(name==='table'){
    if(table||tables.length>=32)return null
    table=[]
   }else if(table){
    if(name==='tr'){
     if(row||table.length>=500)return null
     row=[]
    }else if((name==='td'||name==='th')&&row){
     if(cell!==null||row.length>20)return null
     cell=''
    }else if((name==='/td'||name==='/th')&&row&&cell!==null){
     row.push(norm(cell));cell=null
    }else if(name==='/tr'&&row){
     if(cell!==null)return null
     if(row.length)table.push(row)
     row=null
    }else if(name==='/table'){
     if(row)return null
     if(table.length)tables.push(table)
     table=null
    }
   }
  }
  if(table)return null
  return {text:norm(parts.join('')+html.slice(p)),tables}
 }
 const cleanItem=name=>name.replace(/\s*No price, not in the total$/i,'').trim()
 const one=list=>list.length===1?list[0]:null
 function parse(key,html){
  if(!own(bounds,key)||typeof html!=='string'||html.length>2097152||html.includes('\0'))return null
  if(typeof TextEncoder!=='undefined'&&html.length>524288&&new TextEncoder().encode(html).length>2097152)return null
  const page=read(html)
  if(!page)return null
  const {text,tables}=page,ref=bounds[key],pot=key==='abyss'
  if(!/\b(?:PoE|Path of Exile) 2\b/i.test(text)||/\b(?:Rise of the Abyssal|Fate of the Vaal|Dawn of the Hunt|Return of the Ancients|Mirage League|previous patch|previous league)\b/i.test(text))return null
  const matches=tables.filter(([head])=>head[0]==='Item'&&(pot?
   /^In \d{1,4} maps$/i.test(head[1])&&head[2]==='Per map'&&head[3]==='Price':
   head[1]==='Count'&&head[2]==='Initial Cost'&&head[3]==='Current Value'))
  const list=pot?one(matches):matches.length===2?matches[1]:null
  if(!list)return null
  let maps
  if(pot){
   // This source names the 1.0 release and the creator instead of a league.
   if(!/Abyssal Depths with Ulaman/i.test(text)||!text.includes('Path of Trader')||
      !/PoE 2 1\.0 Full Release by KOSX_01\b/i.test(text)||!/\bAt 4\.8 min per map\b/i.test(text)||
      !/Tier 15 waystone, six modifiers/i.test(text)||!/3\s*[×x]\s*Abyss tablet/i.test(text)||
      !/Atlas master\s*:\s*Doryani/i.test(text)||!text.includes('What it drops'))return null
   maps=Number(list[0][1].split(' ')[1])
   const inputs=one(tables.filter(([h])=>h[0]==='Item'&&h[1]==='Per map'))
   if(!inputs||!inputs.some(([n,c])=>cleanItem(n)==='Abyss tablet (increased chance to lead to Depths)'&&Number(c)===0.3)||
     !inputs.some(([n,c])=>cleanItem(n)==='Waystone (six modifiers)'&&c==='1'))return null
  }else{
   const city=key==='city',title=city?'200% Delirium Expedition Farm':'Breach Hive Farm'
   const author=city?'efrything':'ImSidVicious'
   const sample=one([...text.matchAll(/\bBased on (\d{1,4}) maps Recorded by ([\w-]+)/gi)])
   if(!text.includes('Farm of Exile')||!text.includes(title)||!/\bConquerors of Wraeclast 1\.0\b/i.test(text)||
     !sample||sample[2]!==author||!text.includes('Expenses for one map'))return null
   maps=Number(sample[1])
   if(city?(!/city maps at 200% Delirium/i.test(text)||!text.includes('Verisium Remnant')||!text.includes('Jado')):
     (!text.includes('Hive Colony')||!text.includes('Genesis Tree')||!text.includes('Hiveblood')||!text.includes('Doryani')))return null
   const fees=matches[0].slice(1).filter(row=>row[0])
   const tablet=city?'Expedition Tablet':'Breach Tablet'
   if(fees.length!==(city?2:3)||!fees.some(([n,c])=>n==='Waystone (Tier 15)'&&c==='1')||
     !fees.some(([n,c])=>n===tablet&&Number(c)===(city?0.4:0.1))||
     (!city&&!fees.some(([n,c])=>n===tablet&&Number(c)===0.2)))return null
  }
  const result={maps,loot:{}}
  if(ref.bosses)result.bosses={}
  for(const row of list.slice(1)){
   const name=cleanItem(row[0])
   const kind=own(ref.loot,name)?'loot':ref.bosses&&own(ref.bosses,name)?'bosses':null
   if(!kind)continue
   if(own(result[kind],name)||!/^(?:[1-9]\d{0,6}|[1-9]\d{0,2}(?:,\d{3}){1,2})$/.test(row[1]))return null
   const n=Number(row[1].replaceAll(',',''))
   if(pot&&(!/^\d+(?:\.\d+)?$/.test(row[2])||Math.abs(n/maps-Number(row[2]))>0.0051))return null
   result[kind][name]=n
  }
  return validate(key,result)
 }
 return {parse,validate}
})()
