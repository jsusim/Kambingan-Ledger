'use strict'
const Changelog=(()=>{
 // Append releases in publication order. Keep version strings intact, including 0.10.
 // Dates are the calendar days of the original releases in Manila.
 const dec='2026-12-31',jan='2027-01-01'
 const releases=[
  ['0.1',dec,'Atlas Ledger launched','Import stash screenshots or watch a folder, mark the slots to track and compare snapshots. Live prices, farming costs and elapsed time turn stash changes into net Div/h. The timeline and History keep a record of each run.'],
  ['0.2',dec,'Snapshot timeline in ChatGPT','The timeline now reports changes by tab, elapsed time and hourly returns in ChatGPT. Clearer sync warnings help you spot a run that was only saved locally.'],
  ['0.3',dec,'Session names','Rename the dashboard and individual runs. New sessions get numbered names so they’re easier to find later.'],
  ['0.4',dec,'A neutral starting screen','Stash Overview became the default heading. Saved layouts and session history carried over.'],
  ['0.5',dec,'Seven farming guides','Compare Atlas masters, tablet rolls and waystones. Open a filtered trade search or link a poe.ninja build to tailor suggestions to your character and playstyle.'],
  ['0.6',dec,'Kambingan Ledger and automatic Currency scans','Atlas Ledger became Kambingan Ledger. The scanner learned the Currency tab and its flexible slots. Guests can try the site, and each signed-in player has a separate ledger.'],
  ['0.7',dec,'Four more stash tabs','Added automatic recognition for Expedition, Ritual, Delirium and Abyss. The wealth breakdown shows how much each tab contributes.'],
  ['0.8',dec,'Batch snapshots and liquidation','Combine several screenshots into one checkpoint, inspect profit by item and plan a sale with a discount. This release also added Discord report previews and a guided walkthrough.'],
  ['0.9',jan,'Automatic Discord reports','Save a webhook once to send a report when a session ends. Delivery status shows whether the report arrived.'],
  ['0.10',jan,'Test a webhook','Send a sample report to check Discord delivery without ending a farming session.'],
  ['0.11',jan,'Discord report cards','Formatted reports group key numbers into a card. The preview in the ledger matches the Discord layout.'],
  ['0.12',jan,'Player and strategy labels','Set the player name and farming strategy once per run. Both appear in History and Discord reports.'],
  ['0.13',jan,'A price check at the finish','Finishing a session refreshes market prices first. History and Discord use the same prices, with a retry or a choice to use saved prices if the check fails.'],
  ['0.14',jan,'Windows companion','Pair the companion with the website. It processes screenshots locally and syncs recognized stack counts to the ledger.'],
  ['0.15',jan,'Strategy performance analytics','Compare recorded sessions at live prices or their finish prices. Consistent Div/h removes positive gains from items worth 25 Div or more each.'],
  ['0.16',jan,'City and Nuke guides','Separate sections for 200% Delirium City and Nuke zone farming added six guides with recommended map setups.'],
  ['0.17',jan,'Map costs and Grand Mirror preparation','Estimate net Div/h from clear time, full-use tablet prices, waystones and crafting costs. The Grand Mirror guide explains how to build fog on outer maps.'],
  ['0.18',jan,'All 13 strategies ranked','Compare Mainland, City and Nuke farms by expected net Div/h. The 200% estimates spread scouting, activation and fog-building costs and time across payout maps.'],
  ['0.19',jan,'Omens and other valuable drops','The loot breakdown reprices reported items and flags missing quotes. Include comparable drops from similar runs or replace a sample with your own item counts.'],
  ['0.20',jan,'Compare returns with and without jackpots','Rank all 13 farms by either rate and see both side by side. Items worth 25 Div or more each are marked in the loot breakdown. Where only total loot is known, enter the jackpot portion to complete the comparison. This changelog includes every release since 0.1.'],
  ['0.21',jan,'Consistency and dry streaks','Choose a jackpot cutoff from 5 to 50 Div in Strategies or Analytics. See how much each farm relies on rare drops, remove specific items and simulate 10 to 100 maps where counts support it. Compare median and downside profit with your hourly targets.'],
  ['0.22',jan,'Live farming opportunity alerts','Track gains and declines in expected net Div/h across all 13 guide setups. Filter by farm, direction and minimum change, then see which market price moved the estimate most. Opt in to Discord digests separately. Checks run on launch and every 15 minutes while the ledger is open.'],
  ['0.23',jan,'Shared Discord channel','Signed-in players can opt in to the Kambingan channel without entering a webhook. Choose finished runs and market alerts separately, or share just one report after reviewing it. Personal webhooks stay available.'],
  ['0.24',jan,'Download the Windows companion','Get the Windows x64 beta directly from the Windows companion panel. The ZIP includes the portable app, setup guide, source code and an executable checksum. Sign in to pair it with your ledger.'],
  ['0.25',jan,'Windows companion walkthrough','Follow four steps to install the app, pair your capture folder and confirm your stash scans reached the ledger. Session shows progress while the companion is connected.'],
  ['0.26',jan,'Strategy setup table','Search 23 mainland encounters and 14 guides by modifier, boss, drop or passive. Compare waystones, Atlas Masters, tablet rolls and materials. Each guide now includes purchase priorities, safer alternatives and a batch supply calculator.'],
  ['0.27',jan,'Waystone trade searches','Find recommended waystones in any guide, setup row or supply list. Each link shows its filters. Choose the tier-only search for more listings and enter the price you paid in Costs & pace.'],
  ['0.28',jan,'Fragments tab tracking','Scan all 20 fixed slots on the Fragments subtab. Compare splinters, boss keys and Fates across checkpoints. Breach prices now come from poe.ninja when available. The Windows companion 1.1 beta displays the tab name after an F8 scan.'],
  ['0.29',jan,'Grand Mirror setup for three Expedition Tablets','Start with Breeding Season and add Patient Battue if extra bosses are quick to clear. The 0–200% guide now explains why Matriarch’s Power grants 15% for three tablets and Ancient Inscriptions adds 8% for one type.'],
  ['0.30',jan,'Mainland Atlas rush and Cryptic Keys','Plan a fast route between towers, compare travel and tower supplies and track exploration separately from hideout rewards. Both flexible Currency rows now count Cryptic Keys by icon. Reimport the original full screenshots individually to fill missing counts on matching snapshots in your current session.'],
  ['0.31',jan,'Raven’s Reflection in Fragments and Delirium','See the count and value on import and in batch review. Session shows each tab separately, including missed scans and earlier counts kept when a tooltip hides a slot. Reimporting the original file can fill missing counts on a matching snapshot without adding time.'],
  ['0.32',jan,'Raven’s Reflection in the Fragments list','Raven’s Reflection now appears alongside your other items in the tab you scanned. Removed its separate Session card and special scan messages. Counts, prices and session totals are unchanged.'],
  ['0.33',jan,'Community waystones and comparable returns','Each guide now pairs a waystone search with community sources. Compare lower-cost or higher-investment alternatives where available. Rankings prioritise comparable net Div/h and show why an estimate is set aside. Choose All estimates to see the wider ranking.'],
  ['0.34',jan,'Normal and quad stash tabs','Scan full 12 × 12 and 24 × 24 tabs. Give each tab its own name, combine matching stacks across cells and check uncertain items before saving. Empty grids can set the opening balance. Imports, batches, folder scans and companion captures use the same grid reader.'],
  ['0.35',jan,'Endgame waystones only','All guide searches use T15 or T16. Mainland Atlas rush uses white T15s on connections and towers, with an optional T16 search. Hideout and Grand Mirror scouting costs now use T15. Re-enter any saved travel stone price in Costs & pace. Overrun Abyss includes a separate search for both effectiveness and monster rarity.'],
  ['0.36',jan,'Missed stash scans and tab recovery','Full game screenshots get a second scan of the left stash panel when the full image fails. Finish session lists each tab and flags missing scans. Use Recover tab in History to add a missed fixed tab as a balance. This keeps the original profit, duration and Discord report.'],
  ['0.37',jan,'Back up farming history','History now downloads a private JSON backup of your current and archived runs, stash counts, costs, saved prices and price overrides. It excludes screenshots and Discord credentials.'],
  ['1.0',jan,'Windows desktop beta','Run the tracker and F8 capture from one executable. Restore your history and save to this PC. Configure your own Discord reports. Prices can update online. Guides are included with this version. Earlier entries describe the website.'],
  ['1.1',jan,'Automatic community updates','Strategies → Community checks public farming guides every 12 or 24 hours. Matching loot tables can revise forecasts. Supported Abyss, Nuke and City rolls update their trade links. Check the source and change history, switch to manual checks or continue with saved results offline.'],
  ['1.2',jan,'Local AI strategy reviews','Use Ollama on your PC to review supported community guides in English after each update. See the passages behind each suggestion, open the matching waystone search and compare the extra loot needed to cover a slower map. Ledger calculates returns separately.'],
  ['1.3',jan,'Discord reports, scan checks and safer upgrades','Use Save & enable auto-reports to send each scanned run after saving. Ledger checks for a Discord message ID. History explains skipped runs, shows delivery errors and lets you retry or share manually. Fragments scans check the Breachlord Sac icon and count separately. Confirm empty records zero for a greyed-out slot. Review uncertain stacks and high-value changes before finishing. Estimated runs carry a warning into History and Discord. Pause the timer to compare active and elapsed div/hour. Restore local copies made before upgrades and imports. The v0.38 guides include corrected Hilda costs. Check for guide revisions and optional desktop updates, or preview a bug report before sharing it.'],
  ['1.4','2027-01-02','Smart stash tabs, City Breach and Grand Expedition','F8, imports and batches now recognize selected labels on normal and quad tabs after scrolling. Confirm unclear matches and resized custom layouts before saving. Manage labels in Stash tabs. Jackpots now start at 5 Div per item by default. Strategies and Analytics keep your saved cutoff. Guide revision 42 brings 22 guides and 45 setups. Try full or budget City Breach, Cleansed Abyss, Fracturing Mirrors and premium Nuke Breach. Compare Wombgift conversion, fewer Omens of Light and longer Mirror hunts. Choose Runic chains or Currency chests, plan your island route and look up seven Runeshapes. New full-use tablet and T15 searches include a budget setup. Count travel and rerolls per island. Newer GitHub releases highlight Updates and can trigger a silent Windows notification. Skip, snooze or open the release when ready. Downloads remain manual.']
 ]
 const latest=releases.at(-1)[0]
 function display(){
  const page=$('changelog')
  if(page.innerHTML)return
  page.innerHTML=`<div class="clTools">
    <label class="clSearch">Search updates<input type="search" id="clQuery" placeholder="Try Discord, Abyss or 0.1" autocomplete="off"></label>
    <label>Order<select id="clOrder"><option value="new">Newest first</option><option value="old">Oldest first</option></select></label>
    <span class="small" id="clCount" role="status"></span>
   </div><div id="clTimeline"></div>`
  const update=()=>{
   const term=$('clQuery').value.trim().toLowerCase()
   const version=/^v?\d+\.\d+$/.test(term)
   const list=releases.filter(([v,,title,note])=>version?v===term.replace(/^v/,''):(v+' '+title+' '+note).toLowerCase().includes(term))
   if($('clOrder').value==='new')list.reverse()
   $('clCount').textContent=list.length+' of '+releases.length+' releases'
   let html='',day=''
   for(const [v,date,title,note] of list){
    if(day!==date){
     day=date
     const label=new Date(date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
     html+='<h2><time datetime="'+date+'">'+esc(label)+'</time></h2>'
    }
    const current=v===latest
    html+=`<article class="clRelease${current?' clCurrent':''}"><div class="clVersion">v${v}</div>
     <div><h3>${esc(title)}${current?'<span>Latest</span>':''}</h3>
     <p>${esc(note)}</p>${v==='1.4'?'<a href="#strategies/catalysts">Open City Breach</a>':v==='0.35'?'<a href="#strategies/mainland">Open Mainland Atlas rush</a>':v==='0.34'?'<a href="#tabs">Open stash tabs</a>':v==='0.33'?'<a href="#strategies/rankings">Compare net returns</a>':v==='0.30'?'<a href="#strategies/mainland">Open mainland route</a>':v==='0.29'?'<a href="#strategies/city/grand-mirror">Open Grand Mirror setup</a>':v==='0.27'||v==='0.26'?'<a href="#strategies/setups">Compare setups</a>':(v==='0.25'||v==='0.28')?'<button class="link" data-action="companion">Open companion tutorial</button>':v==='0.24'?'<button class="link" data-action="companion">Open F8 guide</button>':v==='0.23'?'<button class="link" data-action="discordSettings">Open Discord settings</button>':''}</div></article>`
   }
   $('clTimeline').innerHTML=html||'<p class="panel">No releases match. Try a different term or clear the search.</p>'
  }
  $('clQuery').oninput=update
  $('clOrder').onchange=update
  update()
 }
 return {display,latest,count:releases.length}
})()
