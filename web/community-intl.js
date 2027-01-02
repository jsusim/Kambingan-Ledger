'use strict'
// Only read the visible text and known link shapes from each public source.
// No HTML is mounted. The output contains plain text and canonical HTTPS links.
const CommunityIntl=(()=>{
 const bases={kr:'https://www.poe2way.com',ru:'https://exilesbase.com',
  cn:'https://poe2world.com/farming/strategies/',tw:'https://devilcatpoe.com/leagues/abyss-juicy-1-0'}
 const limit=2*1024*1024
 function decode(s){
  return s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|nbsp|amp|middot|quot|apos|lt|gt|ndash|mdash);/gi,(_,k)=>{
   k=k.toLowerCase()
   if(k[0]!=='#')return {amp:'&',nbsp:' ',middot:'·',quot:'"',apos:"'",lt:' ',gt:' ',ndash:'–',mdash:'—'}[k]
   const n=k[1]==='x'?parseInt(k.slice(2),16):Number(k.slice(1))
   return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):' '
  }).normalize('NFKC').replace(/[<>\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,' ')
 }
 const compact=s=>s.replace(/\s+/g,' ').trim()
 const plain=s=>compact(s.replace(/<[^<>]*>/g,' '))
 // Normalize relevant tags once. Bound the input and avoid repeatedly scanning
 // the rest of the document for the end of a missing script or anchor.
 function extract(html,key){
  const parts=[],tags=/<!--[\s\S]*?(?:-->|$)|<([/]?)([a-z0-9!:-]+)\b([^<>]*)>/gi
  let pos=0,ignore='',m,count=0
  while((m=tags.exec(html))){
   if(++count>64000)return ''
   if(!ignore)parts.push(decode(html.slice(pos,m.index)))
   pos=tags.lastIndex
   const t=(m[2]||'').toLowerCase(),close=m[1],attrs=m[3]
   if(ignore){if(close&&t===ignore)ignore='';continue}
   if(!t)continue
   if(!close&&/^(script|style|noscript|template|svg|iframe|textarea)$/.test(t)){ignore=t;continue}
   if(t==='a'&&(key==='kr'||key==='ru')){
    let href=''
    if(!close){
     // Only accept a quoted href, never a data-href or a path off the source domain.
     const attr=attrs.match(/\shref\s*=\s*["']([^"'<>\s]{1,300})["']/i)
     let path=attr?attr[1]:''
     if(path.startsWith(bases[key]+'/'))path=path.slice(bases[key].length)
     if(key==='kr'?/^\/atlas\/farming\/guide\?view=(?:[a-z][a-z0-9-]{0,34}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(path):
       /^\/ru\/blog\/poe2-[a-z0-9-]{2,110}$/.test(path))href=path
    }
    parts.push(close?'</a>':'<a='+href+'>')
   }else if(/^(h[12]|tr|td|th|article|li)$/.test(t))parts.push('<'+close+t+'>')
   else if(t==='time'&&!close){
    const at=attrs.match(/\sdatetime\s*=\s*["'](\d{4}-\d\d-\d\d)(?:T|\s|["'])/i)
    parts.push(' '+(at?.[1]||'')+' ')
   }else parts.push(' ')
  }
  if(!ignore)parts.push(decode(html.slice(pos)))
  return parts.join('')
 }
 function iso(y,m,d){
  const s=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')
  return /^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)?s:''
 }
 const months='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ')
 function stamp(s){
  const ru=[...s.matchAll(/(\d{1,2})\s+([а-яё]{3,8})\s+(20\d\d)/gi)].filter(m=>months.includes(m[2].toLowerCase())).at(-1)
  if(ru)return iso(ru[3],months.indexOf(ru[2].toLowerCase())+1,ru[1])
  const m=s.match(/(20\d\d)\s*[.-]\s*(\d{1,2})\s*[.-]\s*(\d{1,2})/)
  return m?iso(m[1],m[2],m[3]):''
 }
 // A range that includes lower tiers is excluded as a whole.
 const low=s=>/(?:^|[^a-z])(?:t(?:ier)?|т(?:ир)?)\s*[-.:]?\s*0*(?:[1-9]|1[0-4])(?!\d)|(?:^|\D)(?:[1-9]|1[0-4])\s*(?:등급|티어|阶(?:图|引路石)|階(?:圖|換界石)|уров\S*\s+карт)/i.test(s)
 function sections(doc,tag){
  const out=[]
  for(const block of doc.split('<'+tag+'>',161).slice(1)){
   const end=block.indexOf('</'+tag+'>')
   if(end<0)continue
   const label=plain(block.slice(0,end)),rest=block.slice(end+tag.length+3)
   if(label&&!low(label))out.push([label,rest])
  }
  return out
 }
 function taiwan(doc){
  const out=[]
  if(!/1\.0\s*深淵/.test(plain(doc)))return out
  for(const [head,section] of sections(doc,'h2')){
   if(!/^換界石怎麼挑/.test(head))continue
   for(const [row] of sections(section,'tr')){
    const kind=/^我自己的標準/.test(row)?'Strict':/^寬鬆版/.test(row)?'Relaxed':''
    if(!kind||out.some(o=>o.title.includes(kind)))continue
    // Accept only two unambiguous positive targets from the same waystone row.
    // Item rarity and monster rarity are different stats.
    const s=row.replace(/\s/g,'')
    if(!/^(?:我自己的標準(?:\(很嚴格\))?|寬鬆版)(?:(?:怪物效用|物品稀有度)\d{1,2}%(?:以上)?[、,]?){2}$/.test(s))continue
    const effectiveness=Number(s.match(/怪物效用(\d+)%/)?.[1]),itemRarity=Number(s.match(/物品稀有度(\d+)%/)?.[1])
    if(!(effectiveness>=10&&effectiveness<=80&&itemRarity>=10&&itemRarity<=80))continue
    out.push({title:'Abyss · '+kind+' waystones',url:bases.tw,route:'abyss',date:'',
     note:'Look for '+effectiveness+'% monster effectiveness and '+itemRarity+'% item rarity on the same waystone.',
     stone:{effectiveness,itemRarity}})
   }
  }
  return out
 }
 // Island tactics require an island title plus a specific variant. A
 // generic Expedition or mixed comparison doesn't identify either setup.
 const island=/\b(?:grand|island) expeditions?\b|대규모\s*탐험|대탐험|(?:水域|海[岛島]|大型|大)[远遠]征|(?:велик|больш|островн)\S*\s+экспедиц/i
 const otherExpedition=/\bcit(?:y|ies)\b|\bnuke(?:d)?\b|200\s*%|delirium|도시|핵폭탄|핵런|환영|城市|核爆|核[弹彈]|亢[奋奮]|город|оскверн[ёе]нн\S*\s+зон|делириум/i
 function grandVariant(name){
  if(otherExpedition.test(name))return ''
  const chain=/\bjuiced\b|run(?:e|ic) chain|룬\s*연쇄|符文[连連]锁|符文連鎖|цепочк\S*\s+рун|рунн\S*\s+цеп/i.test(name)
  const chests=/currency chests?|low[ -]budget chests?|화폐\s*상자|通[货貨][宝寶]?箱|валютн\S*\s+сундук|сундук\S*\s+с\s+валют/i.test(name)
  return chain===chests?'':chain?'grand-chain':'grand-chests'
 }
 const grandRoute=name=>island.test(name)?grandVariant(name):''
 function china(doc){
  const intro=plain(doc.split('<h2>',1)[0])
  if(!/异界刷宝策略/.test(intro)||!/(?:1\.0|瓦尔克拉斯征服者)/.test(intro))return []
  const date=stamp(intro.match(/20\d\d-\d\d-\d\d\s*(?:核对|更新)/)?.[0]||''),out=[]
  for(const [name,rest] of sections(doc,'h2')){
   const content=plain(rest).replace(/\s/g,'')
   if(low(content)||name.length>70)continue
   let title='',route='',note=''
   if(/乌拉曼深渊/.test(name)){
    const depth=content.match(/通往绝望深渊的几率提高[」】]?\((\d{1,2})[–—~-](\d{1,2})%\)/)
    title='Ulaman Abyss';route='abyss'
    if(depth&&Number(depth[1])>0&&Number(depth[1])<Number(depth[2])&&Number(depth[2])<=20)note='Look for '+depth[1]+'–'+depth[2]+'% increased chance of Abyssal Depths on Abyss tablets.'
    if(content.includes('先用群落规模和物品稀有度'))note+=' Start with pack size and item rarity.'
   }else if(/^裂隙/.test(name)){
    title='Unstable Breach';route='breach'
    if(content.includes('先群落规模,再看物品稀有度'))note='Prioritize pack size, then item rarity.'
    if(content.includes('不稳定裂隙稳定时额外生成稀有怪'))note+=' Look for extra rares on stabilization.'
   }else if(/亢奋/.test(name)&&/恢宏之镜/.test(content)){
    title='Grand Mirror setup'
    const add=content.match(/想更快叠亢奋可选额外(\d{1,2})%亢奋度/)
    if(add&&Number(add[1])){route='grand-mirror';note='For faster buildup, choose the extra '+add[1]+'% Delirium passive.'}
    if(content.includes('优先清稀有怪和首领'))note+=' Clear rares and bosses first.'
   }else if(/城塞/.test(name)&&content.includes('沿一条线推,顺手开塔')){
    title='Citadel scouting';route='mainland';note='Scout in one direction and reveal towers along the way.'
    if(content.includes('优先找首领'))note+=' Rush the map boss to keep moving.'
   }else if(/驱灵祭坛/.test(name)&&content.includes('先找额外重置恩典')){
    title='Nameless Ritual';note='Prioritize extra reward rerolls on Ritual tablets.'
   }else if(/攻城与裂隙/.test(name)&&content.includes('能稳定攻城后再加裂隙')){
    title='Siege and Breach';note='Add Breach once sieges are consistent. Compare extra time against sales.'
   }else if(/水域远征/.test(name)&&content.includes('优先选能连到多个通货箱的岛')){
    title='Island Expedition';route=grandRoute(name+' '+content);note='Choose an island where the explosion chain can reach multiple currency chests.'
   }else if(/草原远征/.test(name)&&content.includes('先加群规模,再试一条效能')){
    title='Grassland Expedition';note='Increase pack size first, then test one effectiveness modifier.'
   }
   if(title&&note.trim()&&!out.some(x=>x.title===title))out.push({title,url:bases.cn,date,route,note:note.trim()})
  }
  return out
 }
 // Index titles are discovery leads, not evidence of measured returns. Preserve
 // the original title and only translate terms explicitly present on this card.
 function describe(name){
  const tags=[]
  for(const [pattern,label] of [
   [/핵폭탄|핵런|оскверн[ёе]нн\S*\s+зон/i,'Nuked zone'],[/도시|город/i,'City'],
   [/균열|разлом/i,'Breach'],[/심연|бездн/i,'Abyss'],[/탐험|экспедиц/i,'Expedition'],
   [/의식|ритуал/i,'Ritual'],[/환영|делириум/i,'Delirium'],[/웅장한 거울|больш\S* зеркал/i,'Grand Mirror'],
   [/골드|золот/i,'Gold'],[/징조|предзнаменован/i,'Omens'],[/혈통 젬|династическ/i,'Lineage gems'],
   [/정화 지역|очищенн\S* област/i,'Cleansed area'],[/성채|цитадел/i,'Citadels'],[/보스런|раш босс/i,'Boss rush'],
   [/공성|замк/i,'Castle siege'],[/사원|храм/i,'Temple'],[/금고|ларц/i,'Strongboxes'],
   [/희귀 몬스터|редк\S* монстр/i,'Rare monsters'],[/힐다|хильд/i,'Hilda'],[/도리아니|дориани/i,'Doryani'],
   [/자도|자두|джадо/i,'Jado'],[/파밍|фарм/i,'Farming']
  ])if(pattern.test(name))tags.push(label)
  if(!tags.length)return null
  if(tags.length>1&&tags.at(-1)==='Farming')tags.pop()
  const tablet=name.match(/(탐험|심연|균열|의식|환영)?\s*서판\s*([1-4])\s*장/)
  const count=tablet?Number(tablet[2]):0
  const type=({탐험:'Expedition',심연:'Abyss',균열:'Breach',의식:'Ritual',환영:'Delirium'})[tablet?.[1]]||''
  const note=[]
  if(count)note.push('Check the setup with '+count+(type?' '+type:'')+' tablet'+(count===1?'':'s')+'.')
  if(/8\s*모드/.test(name))note.push('The guide uses eight modifiers.')
  if(/효율\s*\+\s*몬스터 희귀도/.test(name))note.push('Compare effectiveness with monster rarity.')
  if(/200\s*%/.test(name)&&tags.includes('Delirium'))note.push('This variant targets 200% Delirium.')
  const topic=tags.slice(0,5).join(' · ')
  if(!note.length){
   if(tags.includes('Grand Mirror'))note.push('Review the Grand Mirror setup and include fog preparation in your run time.')
   else if(tags.includes('Nuked zone'))note.push('Check that the Atlas node is inside the affected zone before buying tablets.')
   else if(tags.includes('Ritual'))note.push('Compare tribute costs and reward rerolls across the whole Ritual chain.')
   else if(tags.includes('Lineage gems'))note.push('Check the target gem and its boss before spending a waystone.')
   else if(tags.includes('Breach'))note.push('Check whether the guide targets Hive rewards or Unstable Breaches.')
   else if(tags.includes('Abyss'))note.push('Check whether the guide targets surface packs or Abyssal Depths.')
   else if(tags.includes('Expedition'))note.push('Check the map type and how many Expedition tablets the route requires.')
   else if(tags.includes('Citadels'))note.push('Separate the time spent finding a Citadel from the boss fight.')
   else if(tags.includes('Gold'))note.push('Track gold separately from the value of tradeable drops.')
   else note.push('Check the source for setup costs and sample size before comparing returns.')
  }
  let route=''
  if(!tags.some(t=>['City','Nuked zone','Cleansed area','Delirium'].includes(t))){
   if(tags.includes('Lineage gems')&&/보스|이형 지도/.test(name))route='lineage'
   if(tags.includes('Abyss')&&/울라만|уламан/i.test(name))route='abyss'
   if(tags.includes('Breach')&&/불안정|нестабильн/i.test(name))route='breach'
  }
  if(island.test(name))route=grandRoute(name)
  return {title:topic+' · '+name,note:note.join(' '),route}
 }
 function index(doc,key){
  const seen=new Set(),out=[]
  for(const card of doc.split('<a=',1025).slice(1)){
   const start=card.indexOf('>'),end=card.indexOf('</a>')
   if(start<=0||end<start||end>1700)continue
   const path=card.slice(0,start)
   if(seen.has(path))continue
   const inside=plain(card.slice(start+1,end))
   const after=plain(card.slice(end+4,end+620).split(/<\/?(?:article|li)>|<h2>/)[0])
   if(low(inside)||/(?:게임\s+|(?:PoE|ПоЕ)\s*2\s+)0\.\d|(?:^|-)0-[0-9](?:-|$)/i.test(path+' '+inside))continue
   const name=compact(inside.split(/게임\s*\d+\.|\d{1,2}\s+(?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+20\d\d/i)[0])
   if(name.length<3||name.length>165)continue
   const detail=describe(name)
   if(!detail)continue
   seen.add(path)
   out.push({...detail,url:bases[key]+path,date:stamp(inside+' '+after)})
   if(out.length===32)break
  }
  return out
 }
 function parse(key,html){
  if(!['tw','cn','ru','kr'].includes(key)||typeof html!=='string'||!html.length||html.length>limit)return []
  // Count UTF-8 bytes before processing multibyte responses.
  if(html.length>limit/3){
   let bytes=0
   for(const c of html){
    const k=c.codePointAt(0)
    bytes+=k<128?1:k<2048?2:k<65536?3:4
    if(bytes>limit)return []
   }
  }
  const doc=extract(html,key)
  return key==='tw'?taiwan(doc):key==='cn'?china(doc):index(doc,key)
 }
 return {parse,island,otherExpedition,grandVariant,grandRoute}
})()
