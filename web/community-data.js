'use strict'
// Public HTML is input data only. No remote HTML, script, image or trade URL
// is ever added to the document. Each source has a small fixed record shape.
const CommunityData=(()=>{
 const urls={
  "farm": "https://farmofexile.com/poe2/strategies",
  "kr": "https://www.poe2way.com/atlas/farming",
  "cn": "https://poe2world.com/farming/strategies/",
  "ru": "https://exilesbase.com/ru/blog/guides",
  "patch": "https://vaal.tools/patch-notes/",
  "tw": "https://devilcatpoe.com/leagues/abyss-juicy-1-0",
  "city": "https://farmofexile.com/poe2/article/200-delirium-expedition-farm",
  "abyss": "https://www.pathoftrader.com/farming/abyss-ulaman-depths",
  "nuke": "https://exilesbase.com/ru/blog/poe2-nuked-zone-farm-1-0",
  "hive": "https://farmofexile.com/poe2/article/breach-hive-farm"
}
 const names={farm:'Farm of Exile',kr:'POE2WAY',cn:'POE2 World',ru:'Exiles Base',tw:'DevilCat',nuke:'Exiles Base · Nuke',city:'City Expedition',hive:'Breach Hive',abyss:'Ulaman Depths',patch:'vaal.tools'}
 const keys=Object.keys(urls)
 const region={farm:'EN',kr:'KR',cn:'CN',ru:'RU',tw:'TW',nuke:'RU',city:'EN',hive:'EN',abyss:'EN',patch:'Patch'}
 const mapped={city:'city-expedition',hive:'breach',abyss:'abyss'}
 const routes=new Set([...ROUTES,...SPECIAL_ROUTES].map(r=>r.id))
 const nukeIDs=['nuke-abyss','nuke-expedition','nuke-breach']
 const applies=(item,id)=>item.route===id||item.key==='nuke'&&nukeIDs.includes(id)
 const trim=(s,max)=>typeof s==='string'?s.replace(/[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):''
 function plain(s){
  const entities={nbsp:' ',quot:'"',amp:'&',apos:"'",ndash:'–',minus:'-',percnt:'%'}
  return trim(s.replace(/<[^>]{0,4096}>/g,' ').replace(/&(#x[a-f0-9]{1,6}|#\d{1,7}|[a-z]{2,9});/ig,(a,x)=>{
   const n=x[0]==='#'?Number(x.slice(1).replace(/^x/i,'0x')):0
   return n&&n<=1114111?String.fromCodePoint(n):entities[x]||' '
  }),2000)
 }
 const htmlOnly=s=>s.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
 function safeURL(key,target){
  if(!Object.hasOwn(urls,key)||typeof target!=='string'||target.length>410||/[\s\\<>"'\x00-\x1f]/.test(target))return ''
  try{
   const u=new URL(target,urls[key])
   if(u.origin!==new URL(urls[key]).origin||u.username||u.password)return ''
   const path=u.pathname+u.search
   const valid={farm:/^\/poe2\/article\/[a-z0-9-]+\/?$/,patch:/^\/patch-notes\/[\w-]+\/?$/,kr:/^\/atlas\/farming\/guide\?view=[a-zA-Z0-9_-]+$/,ru:/^\/ru\/blog\/poe2-[a-z0-9-]+\/?$/}
   if(valid[key]? !valid[key].test(path): u.origin+path!==urls[key])return ''
   return u.href
  }catch{return ''}
 }
 function anchors(html,key,fn){
  const rows=[],seen=new Set()
  for(const m of html.matchAll(/<a\b([^>]{0,4096})>([\s\S]{0,18000}?)<\/a\s*>/ig)){
   const href=m[1].match(/(?:^|\s)href\s*=\s*["']([^"']{1,400})["']/i)?.[1]
   const url=href&&safeURL(key,href)
   if(!url||seen.has(url))continue
   const row=fn(url,plain(m[2]))
   if(row){rows.push(row);seen.add(url)}
   if(rows.length>=48)break
  }
  return rows
 }
 function farm(html){
  if(!/Browse\s+Strategies/i.test(html)||!/Conquerors\s+of\s+Wraeclast/i.test(html))return []
  return anchors(html,'farm',(url,label)=>{
   const a=label.match(/^(.{3,126}?)\s*([+-]?\s*\d{1,4}(?:\.\d{1,3})?)\s*divines?\s*\/\s*h\b/i)
   if(!a||!/\bDifficulty\b/i.test(label)||!/\bComplexity\b/i.test(label))return
   const rate=Number(a[2].replaceAll(' ',''))
   if(!Number.isFinite(rate)||Math.abs(rate)>2000)return
   const slug=new URL(url).pathname.split('/').filter(Boolean).at(-1)
   const route=slug==='200-delirium-expedition-farm'?'city-expedition':slug==='breach-hive-farm'?'breach':CommunityIntl.grandRoute(a[1])
   return {url,title:a[1].trim(),rate,route,note:'Publisher estimate'}
  }).sort((a,b)=>b.rate-a.rate)
 }
 function patch(html){
  return anchors(html,'patch',(url,title)=>{
   const m=title.match(/^(\d{1,2}\.\d{1,2}\.\d{1,3}[a-z]?)\s*(?:Hotfix|Patch Notes|$)/i)
   if(!m||!new URL(url).pathname.startsWith('/patch-notes/'+m[1].replaceAll('.','-')))return
   return {url,title,note:'Version from the patch index'}
  }).slice(0,1)
 }
 function nuke(html){
  const section=html.match(/<h2\b[^>]*>(?:(?!<\/h2>)[\s\S]){0,600}Путевые камни и мастер[\s\S]{0,300}?<\/h2\s*>([\s\S]{1,22000}?)(?=<h2\b|<\/article>|$)/i)
  if(!section||!/Оскверн[её]нная зона/i.test(html))return []
  const text=plain(section[1])
  const e=text.match(/Эффективность монстров от (\d{1,2})\s*%/i)
  const backup=text.match(/Путевые камни от (15|16) уровня с эффективностью монстров от (\d{1,2})\s*%/i)
  if(!e||!backup||e[1]!==backup[2]||!/Восемь свойств для Дориани/i.test(text)||!/Для Джадо хватит шести/i.test(text))return []
  return [{title:'Nuke zone · waystones and Atlas Masters',url:urls.nuke,note:'Aim for '+e[1]+'%+ monster effectiveness. Doryani uses eight mods. Jado can run six. Consider rarity after effectiveness.',stone:{effectiveness:+e[1],tier:+backup[1]}}]
 }
 function cityStone(html){
  const s=html.match(/Waystones\s*:?[\s\S]{0,230}?monster effectiveness/i)
  const value=s&&plain(s[0]).match(/Waystones\s*:?\s*corrupted Tier 15 with at least (\d{1,2})\s*% monster effectiveness/i)
  if(!value||!/four Expedition Tablets/i.test(html)||!/Jado/i.test(html))return []
  return [{title:'200% Delirium · City Expedition',url:urls.city,route:'city-expedition',stone:{effectiveness:+value[1],tier:15},note:'Use Jado with four Expedition tablets in a City and a corrupted T15 with '+value[1]+'%+ monster effectiveness.'}]
 }
 function clean(key,raw){
  if(!keys.includes(key)||!raw)return null
  const items=[],seen=new Set()
  for(const m of (Array.isArray(raw.items)?raw.items.slice(0,64):[])){
   const url=safeURL(key,m?.url),title=trim(m?.title,155)
   if(!title||!url||seen.has(url+'|'+title)||/(?:\bT(?:ier\s*)?|^T)(?:[1-9]|1[0-4])\b/i.test(title+' '+m.note))continue
   const rec={key,url,title,note:trim(m.note,340),route:routes.has(m.route)?m.route:'',date:/^20\d\d-\d\d-\d\d$/.test(m.date)?m.date:''}
   if(key==='farm'){
    if(!Number.isFinite(m.rate)||Math.abs(m.rate)>2000)continue
    rec.rate=m.rate
   }
   if(m.stone&&['tw','nuke','city'].includes(key)){
    const {effectiveness,itemRarity,tier=15}=m.stone
    const roll=x=>Number.isInteger(x)&&x>=10&&x<=80
    if(!roll(effectiveness)||![15,16].includes(tier)||key==='tw'&&(!roll(itemRarity)||rec.route!=='abyss'))continue
    rec.stone={effectiveness,tier,...(key==='tw'?{itemRarity}:{})}
   }
   seen.add(url+'|'+title);items.push(rec)
  }
  const sample=mapped[key]?CommunitySamples.validate(key,raw.sample):null
  if(mapped[key]&&!sample||!items.length&&!sample||key==='farm'&&items.length<3)return null
  if(key==='tw'&&items.filter(x=>x.stone).length!==2)return null
  if(key==='patch'&&!/^\d+\.\d+\.\d+/.test(items[0]?.title))return null
  return {items,...(sample?{sample}:{})}
 }
 function parse(key,html){
  if(typeof html!=='string'||html.length>2097152||!html||!keys.includes(key))return null
  const simple=htmlOnly(html)
  if(/<title\b[^>]*>\s*(?:Access denied|Just a moment|Forbidden|Sign in|Log in|Error\b)/i.test(simple))return null
  if(mapped[key]){
   const sample=CommunitySamples.parse(key,html)
   return sample?clean(key,{sample,items:key==='city'?cityStone(simple):[]}):null
  }
  const items=key==='farm'?farm(simple):key==='patch'?patch(simple):key==='nuke'?nuke(simple):CommunityIntl.parse(key,html)
  return clean(key,{items})
 }
 return {urls,names,region,keys,mapped,nukeIDs,applies,parse,clean,safeURL}
})()
