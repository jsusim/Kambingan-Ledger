import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
const scripts=['prices','ledger','waystone-links','trade-links','routes','special-farms','route-notes','community-intl','community-samples','community-data','community','community-ui'].map(s=>fs.readFileSync('web/'+s+'.js','utf8')).join('\n;\n')
const make=(readStore,desktopPost,desktopRequest)=>new Function('readStore','desktopPost','desktopRequest',`
const StrategyUI={invalidate(){}},page='session',esc=x=>String(x).replaceAll('<','&lt;'),stamp=t=>String(t),fmt=x=>x,tone=()=>'',document={}
${scripts}
return {D:CommunityData,C:Community,G:GuideUpdates,N:ROUTE_NOTES,R:ROUTES}
`)(readStore,desktopPost,desktopRequest)
let saved=null,batch=Date.now()-1800000,fail=false,requests=[]
const ref=(slug,title,rate)=>`<a href="/poe2/article/${slug}"><h3>${title}</h3><b>${rate} divines<img src="https://example.invalid">/h</b>Difficulty 4/5 Complexity 4/5</a>`
const farm='<h1>Browse Strategies</h1>Conquerors of Wraeclast '+ref('breach-hive-farm','Breach Hive Farm',36.1)+ref('200-delirium-expedition-farm','200% Delirium Expedition Farm',38.2)+ref('abc','Another route',-8.4)+ref('abc','Another route',999)+
 '<a href="https://invalid.test/poe2/article/abc">Outside 500 divines/h Difficulty Complexity</a><script>'+ref('inject','Injected',999)+'</script>'
const tw='<h1>1.0深淵攻略</h1><h2>換界石怎麼挑</h2><table><tr><td>我自己的標準（很嚴格）</td><td>怪物效用 26% 以上、物品稀有度 44%</td></tr><tr><td>寬鬆版</td><td>物品稀有度 27%、怪物效用 25%</td></tr></table>'
const nuke='<h1>Осквернённая зона</h1><h2>Путевые камни и мастер</h2><li>Эффективность монстров от 42%</li> Восемь свойств для Дориани. Для Джадо хватит шести. Путевые камни от 15 уровня с эффективностью монстров от 42%:<h2>Далее</h2>'
const kr='<a href="/atlas/farming/guide?view=blood">혈통 젬 이형 지도</a>'
const cn='国服 1.0 · 瓦尔克拉斯征服者 · 2026-12-19 核对<h1>异界刷宝策略</h1><h2>裂隙 · 种树</h2>先群落规模，再看物品稀有度'
const ru='<a href="/ru/blog/poe2-delirium-farm-1-0">Фарм Делириума в PoE 2 1.0</a>'
const patch='<a href="/patch-notes/1-0-1-hotfix-9/">1.0.1 Hotfix 9</a>'
let pages={farm,tw,nuke,kr,cn,ru,patch}
const read=async path=>{
 if(path==='/guides')return saved
 assert.equal(path,'/community')
 return {hours:12,running:false,ok:Object.keys(pages),batch,attempt:batch,next:batch+43200000}
}
const post=async(path,body)=>{
 requests.push([path,body])
 if(path==='/guides'&&!fail)saved=JSON.parse(body)
 else if(path!=='/guides')assert.equal(path,'/community')
 return {ok:!fail}
}
const fetch=async path=>{
 const [p,b]=path.split('?batch=')
 assert.equal(Number(b),batch)
 const k=p.split('/')[2]
 assert.ok(Object.hasOwn(pages,k))
 return new Response(pages[k])
}
const {D,C,G,N,R}=make(read,post,fetch)
for(const key of D.keys){
 const u=new URL(D.urls[key])
 assert.ok(fs.readFileSync('native/community-sources.h','utf8').includes(`{"${key}",L"${u.host}",L"${u.pathname}"}`))
}
for(const [k,p] of Object.entries(pages)){
 assert.ok(D.parse(k,p),k)
 assert.equal(D.parse(k,'<title>Access denied</title>'+p),null,k)
 assert.equal(D.parse(k,'<script>'+p+'</script>'),null,k)
}
assert.equal(D.parse('nuke',nuke.replace('15 уровня','12 уровня')),null)
assert.equal(D.parse('nuke',nuke.replace('42%','53%')),null)
assert.equal(D.parse('farm',farm.replace('Conquerors of Wraeclast','Previous League')),null)
assert.equal(D.parse('farm',farm).items.map(x=>x.rate).join(','),'38.2,36.1,-8.4')
for(const url of ['https://a@farmofexile.com/poe2/article/abc','javascript:void(0)','//evil.test/poe2/article/abc','/path', '/poe2/article/abc?id=1'])assert.equal(D.safeURL('farm',url),'')
const islandCards=ref('juiced-grand-expedition-farm','Juiced Grand Expedition farm',15)+ref('island-chests','Grand Expedition Currency chests',12)+ref('ambiguous','Grand Expedition farm',10)
const parsedCards=D.parse('farm',farm+islandCards).items.filter(x=>x.title.includes('Grand Expedition'))
assert.deepEqual(parsedCards.map(x=>x.route),['grand-chain','grand-chests',''])
assert.ok(parsedCards.every(x=>!x.stone&&x.note==='Publisher estimate'))
await C.poll(true)
assert.equal(C.status().fault,'')
assert.equal(C.refreshed().length,7)
assert.equal(requests[1][1],'done:'+batch)
assert.ok(!JSON.stringify(saved).includes('<h1>'))
assert.match(G.panel(),/Community returns/)
assert.ok(!G.panel().includes('example.invalid'))
const query=p=>JSON.parse(gunzipSync(Buffer.from(p.target.split('/').at(-1),'base64url')))
assert.equal(query(C.preset('abyss')).filters.map_filters.filters.map_iir.min,27)
assert.equal(query(C.preset('abyss','Alt')).filters.map_filters.filters.map_iir.min,44)
assert.equal(query(C.preset('nuke-abyss','Rare')).filters.map_filters.filters.map_rare_monsters.min,30)
for(const id of D.nukeIDs){
 const q=query(C.preset(id))
 assert.deepEqual(q.filters.map_filters.filters.map_tier,{min:15,max:15})
 assert.equal(q.filters.map_filters.filters.map_magic_monsters.min,42)
 assert.equal(q.stats[0].filters[0].value.min,id==='nuke-expedition'?6:8)
}
assert.equal(C.revise(R.find(r=>r.id==='abyss'),N.abyss).notes.targets.includes('27%'),true)
const recovered=make(read,post,fetch).C
await recovered.poll(true)
assert.equal(recovered.preset('abyss').value.itemRarity,27)
const oldBatch=batch
pages={tw:tw.replace('27%','28%'),nuke:'<p>Service error</p>'};batch+=1000
await C.poll(true)
assert.equal(C.status().cache.sets.nuke.at,oldBatch)
assert.equal(C.status().cache.errors.nuke,'format')
assert.equal(C.status().cache.errors.kr,'network')
assert.match(C.status().cache.changes[0].text,/28%/)
assert.equal(C.preset('abyss').value.itemRarity,28)
pages={};batch+=1000
await C.poll(true)
assert.equal(requests.at(-1)[1],'retry:'+batch)
assert.equal(C.preset('abyss').value.itemRarity,28)
pages={tw};batch+=1000
fail=true
await C.poll(true)
assert.equal(C.preset('abyss').value.itemRarity,28)
assert.equal(requests.at(-1)[0],'/guides')
fail=false
await C.poll(true)
assert.equal(C.preset('abyss').value.itemRarity,27)
pages={patch:'<a href="/patch-notes/1-1-0/">1.1.0 Patch Notes</a>'};batch+=1000
await C.poll(true)
assert.equal(C.status().blocked,true)
assert.equal(C.preset('abyss').source,undefined)
assert.match(G.panel(),/paused/)
console.log('Community integration passed • source allowlist, sorting, local trade links, offline recovery, partial failures, persistence, patch checks.')
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({farm,tw,nuke,kr,cn,ru,patch}))
