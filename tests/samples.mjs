// Synthetic rows follow the guide sources' visible public table layouts.
// Test the release script and its real forecast, price and history code.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
const ctx=vm.createContext({TextEncoder})
const run=js=>vm.runInContext(js,ctx)
for(const name of ['prices','ledger','trade-links','waystone-links','routes','special-farms','analytics','community-samples','forecast'])
 run(fs.readFileSync(new URL('../web/'+name+'.js',import.meta.url),'utf8'))
const {G,S,all,market}=run('({G:GuideForecast,S:CommunitySamples,all:[...ROUTES,...SPECIAL_ROUTES],market:{rates:START_RATES,checked:Date.now()}})')
const ids={city:'city-expedition',hive:'breach',abyss:'abyss'}
const route=k=>all.find(r=>r.id===ids[k])
const calc=(k,c={},runs=[])=>G.calculate(route(k),market,{},runs,c)
const originals=Object.fromEntries(Object.keys(ids).map(k=>[k,calc(k)]))
const table=(head,rows)=>'<table class="rates"><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+
 '</tr></thead><tbody>'+rows.map(cols=>'<tr>'+cols.map(x=>'<td><span>'+x+'</span></td>').join('')+'</tr>').join('')+'</tbody></table>'
function page(k,n=1,bonus=1){
 const {itemized:{drops,maps}}=originals[k]
 const rows=drops.map(x=>{
  const count=x.count*n+(x.item==='Divine Orb'?bonus:0)
  const name='<a>'+x.item.replaceAll("'",'&#x27;')+'</a>'
  return k==='abyss'?[name+'<small>No price, not in the total</small>',count,count/(maps*n),'—','—','—']:[name,count.toLocaleString('en-US'),'1 chaos','2 chaos','1%']
 })
 if(k==='abyss')return '<title>Abyssal Depths with Ulaman profit · Path of Trader</title>At 4.8 min per map <h2>What it costs</h2>'+
  table(['Item','Per map','Price','Value per map'],[['Abyss tablet (increased chance to lead to Depths)',0.3,'—','—'],['Waystone (six modifiers)',1,'—','—']])+
  '<h2>What it drops</h2>'+table(['Item','In '+maps*n+' maps','Per map','Price','Value per map','Share'],rows)+
  '<p>PoE 2 1.0 Full Release by KOSX_01</p>Tier 15 waystone, six modifiers <p>3×Abyss tablet</p>Atlas master: Doryani'
 const city=k==='city',who=city?'efrything':'ImSidVicious'
 const title=city?'200% Delirium Expedition Farm':'Breach Hive Farm'
 const notes=city?'City maps at 200% Delirium, Jado and additional Verisium Remnants':'Hive Colony + Genesis Tree, Hiveblood, Doryani'
 const tablets=city?[['Expedition Tablet',.4]]:[['Breach Tablet',.1],['Breach Tablet',.2]]
 const head=['Item','Count','Initial Cost','Current Value','Trend']
 rows.push(['Abyss Tablet',3000,'0','0','0'])
 return '<title>'+title+' | Conquerors of Wraeclast 1.0</title>Farm of Exile · PoE 2 <b>Based on</b><i>'+maps*n+' maps</i>Recorded by '+who
  +'<p>'+notes+'</p>Expenses for one map '+table(head,[['Waystone (Tier 15)',1],...tablets])+'<h5>Profits</h5>'+table(head,rows)
}
const cache={}
ctx.Community={sample:key=>cache[key]}
for(const k of Object.keys(ids)){
 const base=originals[k],html=page(k)
 const record=S.parse(k,html)
 assert.ok(record,k+' should match')
 assert.equal(record.maps,base.itemized.maps)
 assert.equal(record.loot['Divine Orb'],base.itemized.raw*record.maps+1)
 assert.equal(record.loot['Abyss Tablet'],undefined)
 if(k==='hive')assert.equal(record.bosses['Breachlord Sac'],8)
 for(const junk of [null,'',html.replace('Tier 15','Tier 5'),html.replace('Divine Orb','Lost data'),html.replace('PoE 2','PoE 1'),
    '<noscript>'+html+'</noscript>','<script>'+html+'</script>','<!-- '+html+' -->',html+html,page(k,1,10000),
    html.replace(' maps',' kills'),html.replace('Chaos Orb','Divine Orb'),html.replace(/(Divine Orb<\/a>(?:<small>[^<]*<\/small>)?<\/span><\/td><td><span>)/,'$1-'),
    html.replace(k==='abyss'?'KOSX_01':'Conquerors of Wraeclast','Wrong League'),
    html.replace(k==='abyss'?'3×':k==='city'?'0.4':'0.2','0.9')])assert.equal(S.parse(k,junk),null,k+' should fail closed')
 assert.equal(S.parse(k,'<script>'+html+'</script>'+html).maps,record.maps)
 assert.equal(S.parse(k,page(k,2)).maps,2*record.maps)
 assert.equal(S.parse('constructor',html),null)
 assert.equal(S.parse(k,'x'.repeat(2*1024*1024)+html),null)
 assert.equal(S.validate(k,{...record,maps:1}),null)
 assert.equal(S.validate(k,{...record,loot:{...record.loot,['__proto__']:1}}),null)
 cache[k]=record
 const current=calc(k)
 assert.match(current.label,/Farm of Exile|Path of Trader/)
 assert.equal(current.cost,base.cost)
 assert.equal(current.minutes,base.minutes)
 assert.ok(Math.abs(current.gross-base.gross-1/record.maps)<1e-7)
 assert.equal(G.marketRows(market).find(m=>m.r.id===ids[k]).base.gross,base.gross)
 assert.equal(calc(k,{minutes:16}).minutes,16)
 assert.equal(calc(k,{gross:123}).gross,123)
 assert.equal(calc(k,{basket:{maps:2,loot:{'Divine Orb':22}}}).gross,11)
 const hist=[{strategy:ids[k],maps:2,costs:0,adjust:0,frames:[{tab:'Currency',t:1000,q:{'Divine Orb':1}},{tab:'Currency',t:601000,q:{'Divine Orb':21}}]}]
 assert.equal(calc(k,{},hist).gross,10)
 if(k==='hive')assert(!calc(k,{skipBoss:true}).itemized.drops.some(x=>x.type==='boss'))
 cache[k]={...record,loot:{unexpected:333}}
 assert.equal(calc(k).gross,base.gross)
}
console.log('Community sample tables passed • setup, league, quantity, history, overrides, alerts and fallback checks.')
