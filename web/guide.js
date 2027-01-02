'use strict'
const Guide=(()=>{
 const steps=[
  ['Start','Save your starting balance',
   `<button class="cpGuide" data-action="companion">Using F8 in PoE 2 →</button>
   <p>No account needed. To continue an existing run, choose <b>History → Restore history</b> and select your JSON backup. Leave the desktop app open while playing.</p>
   <p>Open a stash tab in PoE 2, move your cursor off the items and capture the whole grid. On Windows, press <kbd>F8</kbd> once per tab with the game in front.</p>
   <div class="guideCallout"><b>One tab</b><p>Choose Import screenshots or paste with Ctrl + V.</p><b>Several tabs</b><p>Choose Batch snapshot. Add one shot per tab, review the counts and time, then choose Save checkpoint.</p></div>
   <p>The first count is your starting balance. You can scan Currency, Fragments, Expedition, Ritual, Delirium and Abyss without marking each item. For Fragments, select the <b>Fragments</b> subtab and show all 20 slots. Capture each tab you use before and after farming. Check Session for the count in each tab.</p>
   <p><b>Normal and quad tabs</b> · Include the tab strip and full grid at original size. Give each tab a unique name on its first scan. Ledger recognizes the selected label on this device, even if nearby tabs change. If the label is hidden or looks like another tab, confirm the name before saving. Check uncertain cells, especially small quad numbers. Skipping cells keeps earlier balances for unseen items. The ledger combines stacks when you sort them.</p>`],
  ['Compare','Scan the same tabs again',
   `<p>Farm for a while, stash your loot, then repeat the first scan. For a batch, capture the same tabs again and save a new checkpoint.</p>
   <div class="guideCallout"><div class="row"><span>Start · 8:00 pm</span><b>10 Divines</b></div><div class="row"><span>Next scan · 8:30 pm</span><b>17 Divines</b></div><div class="row"><span>Raw change in 30 minutes</span><b class="pos">+7 Divines</b></div></div>
   <p>Two shots of the same tab from different times belong in <b>Import separately</b>. Files use their last modified time. Pasted shots use paste time.</p>
   <p>If div/hour shows —, check <b>Timeline → Review</b> for matching counts and two different times. Use Review batch to correct the whole checkpoint. Use Pause timer before taking a break and Resume timer before the next scan. Elapsed div/hour includes breaks. Active div/hour removes recorded breaks between scans.</p>`],
  ['Profit','Read your hourly profit',
   `<p><b>Review counts</b> lets you fix uncertain items at the original scan time. Check large changes or missing stacks before finishing. If you choose to finish as an estimate, the warning stays in History and Discord.</p>
   <p><b>Tracked wealth</b> is the latest value of every priced stack you track. <b>Session profit</b> counts changes since the first scan, including gains and losses.</p>
   <div class="guideCallout"><b>Try a sample run</b><p>+7 raw Divines and +4 div in other items, less 1 div in outside costs, gives 10 div profit.</p>
   <div class="row"><label>Time between scans<select id="practiceTime"><option value="15">15 minutes</option><option value="30" selected>30 minutes</option><option value="60">1 hour</option></select></label>
   <strong class="pos" aria-live="polite" id="practiceRate">20 div/h</strong></div></div>
   <p>Use <b>Edit costs &amp; maps</b> to enter only costs paid outside tracked tabs. Spending from a tracked tab already reduces its count.</p>
   <p>Open <b>Profit breakdown → View details</b> for each item. <b>Analytics</b> ranks timed runs by strategy. Compare live prices with the rates saved at finish. Consistent div/h removes positive net gains from items worth at least ${JACKPOT_DIV} div each. A stack of cheaper items stays in. You can try other cutoffs in Strategies or Analytics without changing your saved reports.</p><p>In <b>Strategies</b>, choose <b>Consistency</b> to simulate dry streaks or remove individual drops. Open <b>Market alerts</b> to watch for price changes while the site is open. Discord alerts are optional.</p>`],
  ['Sell','Build a sell list',
   `<p>In <b>Liquidation</b>, choose <b>Session gains only</b> to sell just the extra items you accumulated, or All holdings to include your starting stacks.</p>
   <div class="guideCallout"><b>Example sale</b><p>A stack priced at 10 div with a 5% discount has estimated proceeds of 9.5 div. Set Sell to zero to keep the entire stack.</p></div>
   <p>Use the minimum stack value to skip small trades. Check flagged prices for low trading volume or older quotes. Missing prices are excluded.</p>
   <p><b>Copy sell list</b> prepares your list. You complete the trades in game. Raw Divine Orbs stay off this list.</p>`],
  ['Share','Save or share a run',
   `<p>Choose <b>Finish session</b> to archive your current run at its final prices. In <b>History</b>, you can review the breakdown, export a CSV or share a saved report.</p>
   <div class="guideCallout"><b>Share to Discord</b><p>Choose <b>Set player &amp; strategy</b> in Session. Enter a player name once, then choose a strategy for each run or type your own. Starting from a guide fills it in. Review the labels at Finish session. Discord settings lets you hide either label and choose whether to include your session title, top gains or wealth. <b>Copy report</b> gives you a plain-text version.</p></div>
   <p>Open <b>Session → Discord</b>, paste a text-channel webhook and choose <b>Save &amp; enable auto-reports</b>. Check that you see <b>Discord · Auto</b>. Test webhook sends a sample only. If the test fails, note the Windows or Discord error code. Keep the URL private. After a run with scans, check History for its delivery status. Share to Discord opens a preview for manual delivery. If interrupted, check your Discord channel before using Retry report.</p>
   <p>Use History → Back up history to keep a separate copy. Restore history lists the last 12 local saves, plus automatic copies created before upgrades and history replacements.</p>
   <p>Finish session checks prices and saves them with the run. History and Discord use those same rates.</p>`]
 ]
 function open(i=0){
  const [label,title,content]=steps[i]
  show('How to use Kambingan Ledger',`<div class="guide">
   <div class="guideTabs" role="group" aria-label="Guide topics">${steps.map(([name],j)=>`<button aria-pressed="${i===j}" data-guide-step="${j}">${name}</button>`).join('')}</div>
   <div class="eyebrow">Step ${i+1} of ${steps.length} · ${label}</div>
   <h2>${title}</h2>${content}
   <div class="row sep"><button class="link" id="guideInfo">Pricing, timing &amp; privacy</button><button class="link" id="guideTry">${i===3?'Try a sample sale':i===4?'Preview sample report':'View example session'}</button></div>
   <div class="btnrow">${i?'<button id="guideBack">Back</button>':''}<button class="primary" id="guideNext">${i===steps.length-1?'Finish':'Next · '+steps[i+1][0]}</button></div></div>`)
  for(const b of document.querySelectorAll('[data-guide-step]'))b.onclick=()=>open(+b.dataset.guideStep)
  if(i===2)$('practiceTime').onchange=e=>$('practiceRate').textContent=fmt(600/+e.target.value)+' div/h'
  if(i)$('guideBack').onclick=()=>open(i-1)
  $('guideNext').onclick=()=>i===steps.length-1?closeModal():open(i+1)
  $('guideInfo').onclick=help
  $('guideTry').onclick=()=>{
   if(i===4){
    const s=demoSession()
    DiscordReport.open(s,summarize(s,START_RATES,{}),true);return
   }
   demo=demo||demoSession();page=i===3?'liquidation':'session'
   closeModal();render()
  }
  $('guideNext').focus?.({preventScroll:true})
 }
 return {open}
})()
