# Kambingan Ledger

[![Leave a one-time tip on Ko-fi](ko-fi.svg)](https://ko-fi.com/dew0102) · [Join the Discord community](https://discord.gg/qu4JAzJkyA)

**Track how much you earn per hour in Path of Exile 2.** Take a stash snapshot before and after farming. Kambingan Ledger compares your stack counts, values the changes in Divine Orbs, and saves each run on your PC.

**[Download v1.4 for Windows x64](https://github.com/jsusim/Kambingan-Ledger/releases/tag/v1.4)** · **[Changelog](CHANGELOG.md)** · [Setup and upgrades](START-HERE.txt) · [Build from source](BUILD.md) · [Report an issue](https://github.com/jsusim/Kambingan-Ledger/issues)

Version **1.4** targets **Conquerors of Wraeclast**. The desktop tracker works without a ChatGPT subscription, an API key, or a separate capture companion.

## What changed in v1.4

**Smart stash recognition** follows your selected normal or quad tab when you scroll. Keep the full grid and label visible, press **F8** and confirm a unique name once. F8, imports and batch snapshots also recognize saved custom layouts. Review unclear matches and resized layouts before saving. Use **Stash tabs → Manage saved labels** to forget a match while keeping your balances.

**Jackpot drops** now start at **5 Div per item**. Strategies and Analytics keep your saved threshold. A stack of cheaper items stays in consistent profit.

The app now includes 22 guides and 45 setups from guide revision 42. Open **Strategies → Grand Expedition** to compare the high-investment and budget routes, plan your waystones and tablets, and follow the rune chain. Count the time spent setting up and collecting loot when comparing your own runs.

- **City Breach** has full and budget Catalyst routes without Delirium. Compare the proceeds from Lavish Wombgifts with the estimated Catalyst value before using Hiveblood. Time the travel between Cities and the Genesis Tree conversion.
- **Standard** includes Cleansed Abyss and ordinary Delirium with Fracturing Mirrors. Open Abyss & Depths to see how fewer Omens of Light affect the return.
- **Nuke zone** adds a premium Breach setup. For 200% Delirium, see how a longer Grand Mirror search affects net Div/h. The estimates account for setup time and costs across the payout maps.
- **Rankings** separates partial samples from comparable runs. Enter verified 10/10 tablet prices, travel and elapsed time in **Costs & pace** when the app has no matching quote.

**Desktop → Updates** highlights a newer Windows release above the dashboard. Daily checks also request a silent Windows notification once per new version. Keep the dashboard open or minimized. Windows notification settings can suppress the pop-up. Disable **Show a Windows notification** to keep only the dashboard alert.

Choose **View update** to review the release on GitHub, **Remind tomorrow** to defer it by 24 hours, or **Skip version** to hide it. No download or installation starts automatically. Back up History, exit Ledger from the tray and extract the new ZIP to a fresh folder before launching it.

## What changed in v1.3

Ledger records the Discord delivery status with each new finish. Open **Session → Discord**, paste a text-channel webhook and choose **Save & enable auto-reports**. Look for **Discord · Auto**. You can also configure this in the finish dialog. **Test webhook** only sends a sample. If both the test and a finished report fail, note the error code shown in the app. Never post a screenshot of your webhook URL.

For an older missed run, use **History → Share to Discord** on the saved run. If **Retry report** appears, check the channel for an existing copy first. Restarting and restoring a backup never replay reports automatically.

The Fragments scanner checks the Breachlord Sac icon and stack count separately on F8 captures, imports and batches. An uncertain slot keeps the previous balance if one exists. Use **Review counts → Confirm empty** for a greyed-out slot. For an incorrect older count, use **Timeline → Review** on each affected snapshot in your current run. Enter the correct number and save.

- **Review counts** flags unreadable slots, unidentified Currency items, partial grids, unusually large changes and jackpot drops. Enter the total for the original tab at its original time. If a count cannot be verified, choose to finish as an estimate. History, CSV and Discord retain the warning.
- **Pause timer** records a break. Resume before scanning again. Compare the session’s total rate with the active rate after your next scan.
- **Restore history** now includes separate automatic copies made before an upgrade or a history replacement. They stay on this PC.
- **Desktop → Updates** checks for new Windows ZIPs daily and reviewed strategy data every 12 hours while the dashboard is open. New installations check for stable releases by default. Upgrades keep your existing settings. You can opt into beta releases or use **Check both now**. A new release opens on GitHub only when you choose **View update**. You can postpone or skip a version.
- **Strategies** includes the v0.38 corrections for Hilda, guaranteed Rogue Exiles, 10/10 tablet pricing and Grand Mirror overhead. Compatible revisions can update the bundled guides and reference loot tables. The bundled data works even when the reviewed file is unavailable.
- **Report a bug** prepares a short template. Review the preview, copy it and add details yourself in [Discord](https://discord.gg/qu4JAzJkyA) or [GitHub Issues](https://github.com/jsusim/Kambingan-Ledger/issues).

## Get started

1. Download **Kambingan-Ledger-Desktop-v1.4-Windows-x64.zip** under **Assets** on the [v1.4 release](https://github.com/jsusim/Kambingan-Ledger/releases/tag/v1.4). The automatic **Source code** downloads are for developers.
2. Extract the ZIP. Open `KambinganLedger.exe` on Windows 10 or 11 x64. The local dashboard opens in your browser. Keep one dashboard open or minimized.
3. In PoE 2, use windowed or borderless mode. Open your Currency tab, move the pointer off the items, and press **F8**. Check **Timeline** and resolve any review prompts.
4. Farm a few maps, put the loot in your stash, then capture the same tab again. If you track multiple tabs, scan each one at the beginning and end of the run.
5. In **Session → Edit**, select your strategy, enter your map count, and add expenses paid outside your tracked stash. Select **Finish session** to check prices and save the run to **History**.

The Windows executable is unsigned. Windows may show an unknown publisher warning. Leave your security protections enabled. The ZIP includes a SHA-256 checksum. For the full walkthrough, open **How to use** in the dashboard.

## Reading the numbers

| Metric | What it measures |
| --- | --- |
| Tracked wealth | The latest estimated value of every priced item you scanned, including your Divine Orbs. |
| Net profit | The value of stack changes, plus your adjustments, minus outside costs. Unpriced items are excluded. |
| Net Div/h | Net profit divided by elapsed hours from the first snapshot to the last, including idle time. |
| Active Div/h | Net profit divided by elapsed hours minus recorded breaks. Uncertain scan times can make this unavailable. |
| Consistent Div/h | The rate after removing positive gains on items worth at least 5 Div each. Strategies and Analytics let you change that cutoff and remember your choice. Session reports, Discord and CSV exports use 5 Div each. |

**Example.** You start with 56 Divines and finish with 62. Other stacks gain 5 Div in value. If you spent 1 Div outside the tracked tabs, you earned 10 Div net in 30 minutes, or **20 Div/h**. If a purchase already reduced a tracked balance, leave it out of outside costs.

## What you can track

- **Stash screenshots** — Currency, Fragments, Expedition, Ritual, Delirium and Abyss, plus normal and quad grids. Confirm the selected label once and keep it visible. F8, imports and batches can recognize that label after scrolling and reuse saved custom layouts. Confirm resized custom layouts before saving. Review unidentified items and uncertain counts. You can also import screenshots or paste with **Ctrl+V**.
- **History and Analytics** — Compare strategies, see profit breakdowns, and revalue completed runs at current or saved prices.
- **Strategies** — Check waystones, full-use tablets, Atlas Masters, trade searches, Grand Mirror setup costs, market alerts and dry streak estimates. Forecasts depend on sample quality, market prices and your clear speed.
- **Community reviews** — Choose a 12-hour or 24-hour schedule, or check manually. The tray downloads supported guides. Open the dashboard to apply the results.
- **Optional local AI** — Install [Ollama for Windows](https://ollama.com/download/windows), run `ollama pull qwen3:4b` in PowerShell, then choose **Strategies → Local AI → Detect model → Enable reviews**. Check the cited passages before buying gear or supplies.
- **Optional Discord reports** — Enter your own webhook in Discord settings. Test the destination before enabling automatic reports.

## Common questions

**Why is Div/h blank?** The first scan sets a baseline. Scan the same priced stack again at a different time. Check for missing prices or identical timestamps in Timeline.

**Why did a scan miss an item?** Close tooltips, show the full stash grid, and retry. Check the review queue before accepting large changes. If F8 is unavailable, exit the old capture companion or use **Import screenshots**.

**Where are my runs?** Ledger saves them under `%LOCALAPPDATA%\Kambingan Ledger\Ledger.sqlite3`. Use **History → Back up history** before upgrading. Exit the old version from the tray, then start the new version under the same Windows account. **Restore history** replaces local runs and price overrides. Ledger keeps four pre-upgrade and eight pre-restore copies in `Backups.sqlite3` alongside the main database. Both are private and readable by your Windows account. Keep an independent export elsewhere.

**How do I close Ledger?** Right-click the crystal icon in the Windows notification area and choose **Exit**. Closing the dashboard leaves the tray app running.

## Privacy and bug reports

F8 captures the visible game client, including overlays. Hide private information before capturing. Recognition runs locally. Market and guide updates use public websites. Release and reviewed guide checks contact GitHub without sending your ledger or screenshots. Discord posts go to the channel you configure.

When [filing an issue](https://github.com/jsusim/Kambingan-Ledger/issues), include the Ledger version, display resolution, stash tab type, expected count and observed count. Crop or redact images. **Never publish a webhook URL, database, private history export or account credentials.**

## Support Kambingan Ledger

Kambingan Ledger is free to use. If it helps you plan a farm or track your earnings, you can [leave Dew a one-time tip on Ko-fi](https://ko-fi.com/dew0102). Support is optional. You can also help by reporting a missed item or sharing a reproducible bug.

## For developers

The [Windows host](native/) embeds the [dashboard](web/). See [BUILD.md](BUILD.md) for the Linux toolchain and [tests](tests/) for verification. From the repository root, run

```sh
bash tests/check.sh
```

The suite builds `native/build/KambinganLedger.exe` and checks the ledger, scanner, guides and native interfaces with fixtures. Live Windows capture, external services and real model inference still need testing. See the [changelog](CHANGELOG.md) for release history.

Kambingan Ledger is an independent community project. It is unaffiliated with Grinding Gear Games.
