import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {parse}=new Function(readFileSync(new URL('../web/community-intl.js',import.meta.url),'utf8')+'\nreturn CommunityIntl')()
const sample='4a538edc-77ae-445c-a3ab-8c17038f6848',krPath='/atlas/farming/guide?view='+sample
const anchor=(path,title)=>'<a href="'+path+'">'+title+'</a>'
const nuke=anchor(krPath,'핵폭탄런 도시 탐험 서판 <span>4장</span><span>게임 1.0.0.5</span>')
const korean=parse('kr','<article>'+nuke+' 2026. 12. 29. 공개</article>'+nuke+anchor('/atlas/farming/guide?view=blood','혈통 젬 이형 지도')+anchor('/atlas/farming/guide?view=old','심연 14등급'))
assert.equal(korean.length,2)
assert.equal(korean[0].route,'','A four-tablet Nuke City is not the three-tablet mainland route')
assert.match(korean[0].title,/Nuked zone.*핵폭탄런/)
assert.match(korean[0].note,/4 Expedition tablets/)
assert.equal(korean[0].date,'2026-12-29')
assert.equal(korean[0].url,'https://www.poe2way.com'+krPath)
assert.equal(korean[1].route,'lineage')
assert.equal(korean[1].date,'')
const ru='/ru/blog/poe2-delirium-farm-1-0'
const russian=parse('ru',anchor('https://exilesbase.com'+ru,'Фарм Делириума в PoE 2 1.0 <b>200%</b> 27 декабря 2026 г. обновлено 31 декабря 2026 г.')+
 anchor('/ru/blog/poe2-guide','Фарм Бездны 31 февраля 2027 г.')+anchor('/ru/blog/poe2-low','Фарм Бездны T14')+anchor('/ru/blog/poe2-test','Фарм PoE 2 0.5')+anchor('/ru/blog/poe1-legacy','Фарм Бездны'))
assert.equal(russian.length,2)
assert.equal(russian[0].date,'2026-12-31')
assert.match(russian[0].title,/Фарм Делириума/)
assert.match(russian[0].note,/200% Delirium/)
assert.equal(russian[1].date,'')
const intro='<strong>国服 1.0 · 瓦尔克拉斯征服者 · 2026-12-19 核对</strong><h1>异界刷宝策略</h1>'
const cnBody='<h2>乌拉曼深渊</h2><h3>石板怎么挑</h3>通往绝望深渊的几率提高」（10&ndash;20%）'+
 '<h2>裂隙 · 种树</h2>先群落规模，再看物品稀有度'+
 '<h2>老汉 · T1 刷城堡</h2><h2>城塞 · 首领速杀</h2>沿一条线推，顺手开塔'+
 '<h2>200% 亢奋</h2>恢宏之镜。想更快叠亢奋可选额外 30% 亢奋度。'
const cn=parse('cn',intro+cnBody)
assert.deepEqual(cn.map(x=>x.route),['abyss','breach','mainland','grand-mirror'])
assert.ok(cn.every(x=>x.date==='2026-12-19'&&!x.stone))
assert.match(cn[0].note,/10–20%.*tablets/)
assert.match(cn[1].note,/pack size, then item rarity/)
assert.match(cn.at(-1).note,/30%/)
assert.equal(parse('cn',intro+cnBody.replace('10&ndash;20','12&ndash;18'))[0].note.includes('12–18%'),true)
assert.equal(parse('cn',intro+'<h2>城塞</h2>T11 沿一条线推，顺手开塔').length,0)
assert.equal(parse('cn',intro+'<h2>水域远征</h2>优先选能连到多个通货箱的岛。')[0].route,'grand-chests')
assert.equal(parse('kr',anchor(krPath,'대규모 탐험 룬 연쇄 파밍'))[0].route,'grand-chain')
assert.equal(parse('ru',anchor(ru,'Большая экспедиция валютные сундуки'))[0].route,'grand-chests')
assert.equal(parse('kr',anchor(krPath,'핵런 도시 대규모 탐험 화폐 상자'))[0].route,'')
const row=(a,b)=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>'
const tw=(body)=>'<h1>1.0深淵攻略</h1><h2>換界石怎麼挑</h2><table>'+body+'</table><h2>碑牌</h2>'+row('寬鬆版','怪物效用 12%、物品稀有度 22%')
const strict=row('我自己的標準（很嚴格）','怪物效用 <b>25&#37;</b> 以上、物品稀有度 40%')
const easy=row('寬鬆版','物品稀有度 25%、怪物效用 25%')
const abyss=parse('tw',tw(strict+easy+row('專打祭祀','怪群 30%')))
assert.deepEqual(abyss.map(x=>x.stone),[{effectiveness:25,itemRarity:40},{effectiveness:25,itemRarity:25}])
assert.ok(abyss.every(x=>x.route==='abyss'))
assert.notEqual(abyss[0].title,abyss[1].title)
assert.equal(parse('tw',tw(strict.replace('40%','44%')))[0].stone.itemRarity,44)
for(const bad of [strict.replace('物品','怪物'),strict.replace('40%','140%'),strict.replace('以上','以下'),strict.replace('25&#37;',''),strict.replace('40%','40–45%'),row('寬鬆版','物品稀有度 25%')+row('我自己的標準','怪物效用 25%')])assert.deepEqual(parse('tw',tw(bad)),[])
for(const key of ['cn','tw','kr','ru','other'])for(const html of [null,undefined,'',{},'<html>no guides</html>','<div>blocked</div>','<script>'+nuke+intro+cnBody+'</script>','<template>'+nuke+'</template><!-- '+nuke+' -->'])assert.deepEqual(parse(key,html),[])
for(const bad of ['https://www.poe2way.com.evil'+krPath,'//bad.example'+krPath,'javascript:alert(1)',krPath+'&next=bad',krPath+'#else',krPath+'/../hack'])assert.deepEqual(parse('kr',anchor(bad,'심연 파밍')),[])
assert.deepEqual(parse('kr','한'.repeat(700000)+nuke),[])
assert.deepEqual(parse('kr','<script>'+nuke),[])
assert.equal(parse('kr',anchor(krPath,'심연 &lt;img&gt; 파밍'))[0].title.includes('<'),false)
console.log('International guide tests passed · KR/RU discovery and dates, CN strategy notes, TW waystones, unsupported and malformed inputs.')
