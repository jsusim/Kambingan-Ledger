'use strict'
// Headlines identify pages to read. Only text from the corresponding guide
// can become evidence. No DOM, remote media, index estimates or AI-selected URLs.
const AiResearch=(()=>{
 const D=CommunityData,ids=new Set([...ROUTES,...SPECIAL_ROUTES].map(r=>r.id))
 const indexes=['farm','kr','ru'],fixed=['cn','tw','city','hive','abyss','nuke']
 const extra=Object.freeze({
  boxes:'https://exileworkbench.com/farming/strongboxes',
  mainland:'https://exileworkbench.com/farming/atlas-rush',
  hideouts:'https://goffmeta.com/poe-2/guides/poe-2-atlas-and-waystones-guide',
  castle:'https://poe2fun.com/guides/poe2-conquerors-castle-farming-guide',
  rares:'https://poexile.com/farming/loot/'
 })
 const sections={
  boxes:/^how to run it$/i,mainland:/^how to run it$/i,
  hideouts:/^player hideouts and the corrupted precursor beacon$/i,
  castle:/^(solo castle farming after sevira|how do i reset a green castle\??)$/i,
  rares:/^rare monsters$/i
 }
 const compact=s=>s.normalize('NFKC').replace(/[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,' ').replace(/\s+/g,' ').trim()
 const unsafe=s=>/[<>]|(?:https?:|www\.|javascript:|data:|@[\w-]+\.|discord\.gg|\bwebhook|\bsystem\b.{0,15}\bprompt|\b(?:developer|assistant|system)\s*:|\b(?:ignore|disregard|forget|override|prompt|instructions?|password|apikey|ollama|powershell|curl|chatgpt)\b|игнорир|инструкц|парол|промпт|忽略|提示词|指令|提示詞|密码|密碼|무시|프롬프트|지침|비밀번호)/i.test(s)
 const old=s=>/(?:\b(?:poe|path of exile)\s*1\b|(?:poe\s*2|игр[аы]|게임|patch|version)\s*(?:v?0\.\d+|1\.[1-9])|(?:^|-)0-\d(?:-|$))/i.test(s)
 const low=s=>/(?:^|[^a-zа-я])(?:t(?:ier)?|т(?:ир)?)\s*[-.:]?\s*0*(?!(?:15|16)(?!\d))\d+|(?:^|\D)(?:[1-9]|1[0-4])\s*(?:티어|등급|阶(?:图|引路石)|階(?:圖|換界石)|уров\S*\s+(?:карт|путев))|путев\S*\s+кам\S*\s+(?:от\s+)?(?:[1-9]|1[0-4])\s+уров/i.test(s)
 const partial=/(?:partially used|used tablets?|remaining charges?|\b(?:[0-9]\/10|0\/1)\b.{0,18}tablets?|tablets?.{0,18}\b(?:[0-9]\/10|0\/1)\b)/i
 const bad=s=>unsafe(s)||old(s)||low(s)||partial.test(s)
 const money=/(?:\bdiv(?:ine)?s?\s*\/(?:\s*h|\s*map)|\d\s*(?:divines?\b|диван|божественн|신성한 오브|神圣石)|profit\s*\/|стоимост|в час|시간당|每小时)/i
 const abyss=/\babyss|심연|深[渊淵]|бездн/i,breach=/\bbreach|균열|裂隙|разлом/i,exp=/expedition|탐험|远征|遠征|экспедиц/i
 const city=/\bcit(?:y|ies)\b|도시|城市|город/i,nuke=/\bnuke(?:d)?\b|핵폭탄|핵런|核爆|核弹|核彈|оскверн[ёе]нн\S*\s+зон/i
 const mirror=/grand mirror|웅장한 거울|恢宏之镜|恢宏之鏡|больш\S* зеркал/i
 const rare=/rare (?:packs?|monsters?|stack)|희귀 (?:몬스터|몹)|稀有怪|редк\S* монстр/i
 const {island,otherExpedition,grandVariant,grandRoute}=CommunityIntl
 const grand=id=>id==='grand-chain'||id==='grand-chests'
 const typed=(s,prefix)=>[abyss.test(s)&&'abyss',breach.test(s)&&'breach',exp.test(s)&&'expedition'].filter(Boolean).map(k=>prefix+k)
 // These variants need explicit evidence. Never inherit the generic Nuke
 // waystone section, the City Expedition page or the Ulaman sample.
 const cleansed=/\bcleansed\b|정화(?:된)?\s*(?:지역|지도)|[净淨]化地[图圖区區]|очищенн\S*\s+(?:област|карт)/i
 const ordinary=/\bfracturing mirrors?\b|\b(?:ordinary|regular) delirium\b|일반\s*환영|普通亢[奋奮]|обычн\S*\s+делириум/i
 const catalyst=/\bcatalysts?\b|촉매|催化[剂劑]|катализатор/i
 const cheap=/\b(?:budget|low[- ]cost|cheap)\b|저자본|저예산|低[价價配]|бюджетн/i
 const premium=/\b(?:juiced|premium|full set|high[- ]investment|triple[- ]rolls?)\b|고자본|高投[资資]|дорог\S*\s+вариант/i
 const heavy=s=>mirror.test(s)||/200\s*%/.test(s)
 const variants=new Set(['abyss-cleansed','abyss-mirrors','city-catalysts','city-catalysts-budget','nuke-breach-juiced'])
 function variant(s){
  if(abyss.test(s)&&(cleansed.test(s)||ordinary.test(s))){
   if(city.test(s)||nuke.test(s)||heavy(s)||breach.test(s)||exp.test(s)||cleansed.test(s)&&ordinary.test(s))return []
   return [cleansed.test(s)?'abyss-cleansed':'abyss-mirrors']
  }
  if(breach.test(s)&&city.test(s)&&catalyst.test(s)){
   if(nuke.test(s)||heavy(s)||abyss.test(s)||exp.test(s)||cheap.test(s)&&premium.test(s))return []
   return [cheap.test(s)?'city-catalysts-budget':'city-catalysts']
  }
  if(nuke.test(s)&&breach.test(s)&&premium.test(s))
   return city.test(s)||cheap.test(s)||abyss.test(s)||exp.test(s)?[]:['nuke-breach-juiced']
  return null
 }
 function variantMatches(route,s){
  const explicit=variant(s)
  if(explicit&&!explicit.includes(route))return false
  if(!variants.has(route))return !(route==='nuke-breach'&&premium.test(s)||route==='abyss'&&(ordinary.test(s)||cleansed.test(s)))
  if(exp.test(s)||island.test(s))return false
  if(route==='nuke-breach-juiced')return !city.test(s)&&!abyss.test(s)&&!cheap.test(s)
  if(nuke.test(s)||heavy(s))return false
  if(route.startsWith('city-catalysts'))return !abyss.test(s)&&!(route==='city-catalysts'?cheap:premium).test(s)
  return !city.test(s)&&!breach.test(s)&&!(route==='abyss-cleansed'?ordinary:cleansed).test(s)
 }
 function topic(s){
  if(!s||bad(s)||/amanamu|gold farm|골드 파밍|ritual|ритуал|祭坛/.test(s.toLowerCase()))return []
  if(island.test(s))return [grandRoute(s)].filter(Boolean)
  if(/island/i.test(s))return []
  const specificVariant=variant(s)
  if(specificVariant)return specificVariant
  if(cleansed.test(s)||ordinary.test(s))return []
  if(nuke.test(s)){
   if(city.test(s))return [] // Four-tablet City nukes have a different setup.
   const specific=typed(s,'nuke-')
   return specific.length?specific:D.nukeIDs
  }
  if(/lineage|혈통 (?:젬|보조)|династическ|血脉辅助|血統輔助/i.test(s))return ['lineage']
  if(/hideouts?|은신처|藏身[处處]|убежищ/i.test(s))return ['hideouts']
  if(/warlord|castle|siege|공성|攻城|城堡|замк|замок|осад/i.test(s))return ['castle']
  if(/(?:atlas|tower|mainland) (?:rush|scout|explor|travers)|(?:progress|explor)\w* (?:the )?atlas|开塔|開塔|城塞|지도 개방|탑런|разведк\S* атлас/i.test(s))return ['mainland']
  if(city.test(s)){
   if(/mixed|혼합|混合|смешан/i.test(s)||typed(s,'').length>=2)return ['city-mixed']
   return [abyss.test(s)?'city-abyss':exp.test(s)?'city-expedition':''].filter(Boolean)
  }
  if(mirror.test(s))return ['grand-mirror']
  if(/делириум|\bdelirium\b|환영|亢奋|亢奮/i.test(s))return abyss.test(s)||breach.test(s)?[]:['grand-mirror']
  if(/buried strongbox|cryptic key|매장된 금고|埋藏的保险箱|зарыт\S* ларц|закопан\S* ларц/i.test(s))return ['boxes']
  if(rare.test(s)&&(!breach.test(s)&&!abyss.test(s)||breach.test(s)&&abyss.test(s)))return ['rares']
  return [abyss.test(s)?'abyss':breach.test(s)?'breach':''].filter(Boolean)
 }
 function valid(key,url){
  if(typeof url!=='string'||url.includes('#')||url.length>410)return false
  if(Object.hasOwn(extra,key))return url===extra[key]
  if(fixed.includes(key))return url===D.urls[key]
  return indexes.includes(key)&&!url.endsWith('?')&&D.safeURL(key,url)===url&&!Object.values(D.urls).some(u=>url.replace(/\/$/,'')===u)
 }
 function plan(cache){
  if(!Number.isSafeInteger(cache?.attempt)||cache.attempt<=0)return []
  const fresh=k=>cache.sets?.[k]?.at===cache.attempt&&!cache.errors?.[k]
  const base=fixed.filter(fresh).map(key=>({key,url:D.urls[key]})),pool=[],seen=new Set()
  for(const key of indexes){
   if(!fresh(key)||!Array.isArray(cache.sets[key].items))continue
   for(const item of cache.sets[key].items.slice(0,64)){
    const url=item?.url
    if(!valid(key,url)||seen.has(url)||typeof item.title!=='string'||old(url))continue
    const title=compact(item.title.slice(0,155)),routes=topic(title)
    if(!routes.length)continue
    pool.push({key,url,routes,date:String(item.date||'').slice(0,10)})
    seen.add(url)
   }
  }
  // Rotate through regions and distinct topics, using recency to break ties.
  const covered=new Set(),picks=[],counts={farm:0,kr:0,ru:0}
  const score=x=>Number(x.routes.some(id=>!covered.has(id)))*3-counts[x.key]
  while(pool.length&&picks.length<12){
   pool.sort((a,b)=>score(b)-score(a)||b.date.localeCompare(a.date))
   const doc=pool.shift()
   doc.routes.forEach(id=>covered.add(id))
   counts[doc.key]++
   picks.push(doc)
  }
  const refs=[...fixed,...indexes].some(fresh)?Object.entries(extra).map(([key,url])=>({key,url})):[]
  return [...base,...refs,...picks]
 }
 const entities={nbsp:' ',amp:'&',middot:'·',quot:'"',apos:"'",ndash:'–',mdash:'—',percnt:'%',lt:'<',gt:'>'}
 function decode(s){
  return s.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,8});/ig,(_,k)=>{
   if(k[0]!=='#')return entities[k.toLowerCase()]||' '
   const n=Number(k.slice(1).replace(/^x/i,'0x'))
   return n>0&&n<=1114111&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):' '
  })
 }
 // A bounded, read-only scanner keeps heading boundaries. Ignore scripts,
 // links' attributes, sidebars, form controls and hidden sections entirely.
 function lines(html){
  if(typeof html!=='string'||html.length>2097152)return []
  const tags=/<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z0-9!:-]+)\b([^<>]*)>/gi
  const rows=[]
  let position=0,buf='',label='',skip='',depth=0,count=0,match
  function flush(){
   const text=compact(decode(buf))
   buf=''
   if(text)rows.push({tag:label,text:label&&text.length>300?'<oversized heading>':text})
  }
  while((match=tags.exec(html))){
   if(++count>64000||rows.length>10000)return []
   if(!skip)buf+=html.slice(position,match.index)
   position=tags.lastIndex
   const t=(match[2]||'').toLowerCase(),closing=match[1]
   if(skip){
    if(skip===t){
     if(closing&&--depth===0)skip=''
     else if(!closing&&!/^(?:script|style|textarea)$/.test(t))depth++
    }
    continue
   }
   if(!t)continue
   if(!closing&&(/^(?:script|style|noscript|template|svg|iframe|textarea|nav|aside|footer|form|pre|code|dialog|select)$/.test(t)||
      (!/^(?:img|input|br|meta|link|hr|source|path)$/.test(t)&&/\s(?:hidden(?:\s|>|$)|aria-hidden=["']true|style=["'][^"']{0,256}(?:display:\s*none|visibility:\s*hidden))/i.test(match[3])))){
    if(!match[3].endsWith('/')){skip=t;depth=1}
    buf+=' '
    continue
   }
   if(/^(?:title|h[1-6])$/.test(t)){
    flush()
    label=closing?'':t
   }else if(!label&&/^(?:br|p|li|div|tr|article|section|main|ul|ol|blockquote)$/.test(t))flush()
   else buf+=' '
  }
  if(!skip)buf+=html.slice(position)
  flush()
  return rows
 }
 // Rank setup and execution details ahead of generic descriptions. Never
 // transfer a section for one encounter to a different one on the same page.
 const signals=[
  /runic|verisium|currency chests?|룬\s*연쇄|화폐\s*상자|符文|通[货貨]箱|рунн|валютн\S*\s+сундук/i,
  /waystones?|\bT(?:ier )?1[56]\b|경로석|換界石|引路石|путев\S* кам/i,
  /tablet|서판|碑牌|[石碑]板|плитк/i,
  /atlas master|hilda|jado|doryani|ancient inscriptions|대가|힐다|자[도두]|도리아니|大师|大師|Хильд|Джадо|Дориани|мастер/i,
  /pack size|rarity|effectiveness|modifiers?|rare monsters?|군단|몬스터|희귀|속성|群落规模|效用|稀有度|稀有怪|эффективност|редкост|редк\S* монстр|свойств/i,
  /prefer|prioriti[sz]e|clear|avoid|rush|place|skip|choose|target|stabili[sz]|세요|순서|조합|优先|先|提高|叠|增加|以上|бер[ие]|найд|возьм|постав|ищите|стабилиз/i,
  /boss|anomal|towers?|beacons?|hideout|affected map|supp(?:ly|lies)|warlord|beckon|strongbox|buried box|cartographer|depths|remnant|detonat|explosive|fog|hive|unstable|지도|보스|숲|地[图圖]|城塞|[开開]塔|首领|深[渊淵]|亢奋|босс|карт|туман|глубин/i,
  /\d+\s*%|(?:\b[3468]|three|four|six|eight)\s+(?:mods?|tablets?|different|expedition)|\d+장/i
 ]
 const strength=s=>signals.reduce((n,re)=>n+Number(re.test(s)),0)
 const nukeSection=s=>{
  const explicit=typed(s,'nuke-')
  if(explicit.length)return explicit.length===1?explicit:[]
  if(/waystone|atlas master|путев\S* кам|мастер|경로석|石板|引路石/i.test(s))return D.nukeIDs
  return []
 }
 const routeFilter={
  boxes:/strongbox|buried|boxes|cartographer|researcher|detonat|explosive/i,
  mainland:/tower|hideout|atlas|uncover|reveal/i,
  castle:/suppl|warlord|beckon|siege|castle|sword|battle|open layout|flank|t15/i,
  hideouts:/hideout|beacon|chest|neighbours?|affected|marked|next to it/i,
  rares:/monster|pack size|rarity|atlas/i
 }
 const rejectHeading=/^comments?|^related |^see also|^more guides|^комментарии|^читайте также|^обсуждение|^댓글|^其他攻略|^评论|^留言/i
 function extract(doc,html){
  if(!valid(doc?.key,doc?.url))return []
  const {key,url}=doc,rows=lines(html)
  if(!rows.length)return []
  const title=rows.find(r=>r.tag==='title')?.text||'',head=rows.find(r=>r.tag==='h1')?.text||''
  if(bad(title)||bad(head)||/access denied|just a moment|forbidden|sign in|log in|error\b|not found/i.test(title+' '+head))return []
  const detail=indexes.includes(key),extraDoc=Object.hasOwn(extra,key)
  if(!detail&&key!=='cn'&&(island.test(head||title)||variant(head||title)))return []
  let scope
  if(detail){
   // A stale slug or a retitled post must independently match the new heading.
   scope=topic(head||title).filter(id=>!doc.routes||doc.routes.includes(id))
   if(!scope.length&&doc.routes?.some(grand)&&!otherExpedition.test(head||title)){
    const variant=grandVariant(head||title)
    if(doc.routes.includes(variant))scope=[variant]
   }
   if(!scope.length)return []
  }else scope=extraDoc?[]:key==='tw'?['abyss']:D.mapped[key]?[D.mapped[key]]:[]
  const isNuke=key==='nuke'||scope.some(id=>D.nukeIDs.includes(id))
  const page=(head||title||D.names[key]||key).slice(0,110)
  let h2='',h3='',active=scope,started=!head,foundH1=false
  const evidence=[]
  for(const {tag,text} of rows){
   if(tag==='title')continue
   if(tag==='h1'){
    if(foundH1)break
    foundH1=started=true
    continue
   }
   if(!started)continue
   if(tag){
    if(rejectHeading.test(text))break
    if(tag==='h2'){
     h2=text;h3=''
     if(bad(h2)){active=[];continue}
     if(extraDoc)active=sections[key].test(h2)?[key]:[]
     else if(key==='cn')active=/^水域远征$/.test(h2)?['grand-chests']:topic(h2)
     else if(island.test(h2)&&!scope.some(grand))active=[]
     else if(isNuke)active=nukeSection(h2).filter(id=>!scope.length||scope.includes(id))
     else active=scope
    }else h3=text
    continue
   }
   if(!active.length||bad(h3)||text.length>3500||bad(text)||money.test(text))continue
   const heading=(h3||h2).slice(0,86)
   for(const part of text.length>360?text.split(/(?<=[.!?。！？])\s+/u,24):[text]){
    if(part.length<10||part.length>360||strength(part)<1)continue
    if(/no price|recorded by|profit per|cost per|©|how we calculate|^image credit|^watch the/i.test(part))continue
    if(extraDoc&&!routeFilter[key].test(part))continue
    if(/^\d+\s*[×x]?\s*(?:waystones?|tablets?)\b.{0,9}$/i.test(part))continue
    const label=key==='cn'||isNuke?h2:heading
    const title=(page+(label?' · '+label:'')).slice(0,155)
    if(bad(title))continue
    // A City article can explicitly describe Hilda's shared benefit for
    // distinct tablet types. Reuse just that mechanic for mixed Cities.
    const mixed=active.includes('city-abyss')&&/\bHilda\b/i.test(part)&&/Ancient Inscriptions/i.test(part)&&
     /(?:different|distinct) tablet types?/i.test(part)&&!/Rogue Exile|Ulaman|Abyss|Doryani|expedition/i.test(part)
    for(const route of mixed?[...active,'city-mixed']:active){
     if(!variantMatches(route,h2+' '+h3+' '+part))continue
     if(grand(route)){
      const context=h2+' '+h3+' '+part
      if(otherExpedition.test(context)||[h2,h3,part].some(t=>grandVariant(t)&&grandVariant(t)!==route))continue
      if(key==='cn'&&h2==='水域远征'&&grandVariant(part)!=='grand-chests')continue
     }else if(island.test(h3+' '+part))continue
     if(route==='grand-mirror'&&!/fog|delirious|mirror|亢奋|稀有怪|之镜|환영|거울|туман|зеркал|делириум|процент/i.test(part))continue
     if(ids.has(route))evidence.push({route,url,key,title,text:part})
    }
    if(evidence.length>=360)return evidence
   }
  }
  return evidence
 }
 function rank(route,all){
  if(!ids.has(route)||!Array.isArray(all))return []
  const pool=[],used=new Set(),perPage=new Map(),chosen=[]
  for(const e of all){
   if(e?.route!==route||!valid(e.key,e.url)||typeof e.text!=='string'||typeof e.title!=='string')continue
   if(!e.title||e.title.length>155||e.text.length<10||e.text.length>360||bad(e.title)||bad(e.text)||money.test(e.text))continue
   const norm=compact(e.text).toLowerCase()
   if(used.has(norm)||!strength(e.text))continue
   used.add(norm)
   pool.push({route,url:e.url,key:e.key,title:e.title,text:e.text})
  }
  const score=e=>strength(e.text)*5+Math.min(e.text.length,180)/180+(route==='city-mixed'&&/Ancient Inscriptions/i.test(e.text)?5:0)
  pool.sort((a,b)=>score(b)-score(a))
  for(let pass=0;pass<2;pass++){
   for(const e of pool){
    if((perPage.get(e.url)||0)!==pass||chosen.includes(e))continue
    perPage.set(e.url,pass+1)
    chosen.push(e)
    if(chosen.length===6)return chosen
   }
  }
  return chosen
 }
 return {plan,extract,rank,extra}
})()
