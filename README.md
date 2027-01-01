# Kambingan Ledger

[![Leave a one-time tip on Ko-fi](ko-fi.svg)](https://ko-fi.com/dew0102)
[![Support Kambingan Ledger on Patreon](patreon.svg)](https://www.patreon.com/cw/Dew136)

**Track how much you earn per hour in Path of Exile 2.** Take a stash snapshot before and after farming. Kambingan Ledger compares your stack counts, values the changes in Divine Orbs, and saves each run on your PC.

**[Download the Windows x64 beta](https://github.com/jsusim/Kambingan-Ledger/releases/tag/v1.2-beta)** · [Setup and upgrades](START-HERE.txt) · [Build from source](BUILD.md) · [Report an issue](https://github.com/jsusim/Kambingan-Ledger/issues)

Version **1.2 beta** targets **Conquerors of Wraeclast**. The desktop tracker works without a ChatGPT subscription, an API key, or a separate capture companion.

## Get started

1. Go to **Releases** and download the ZIP ending in **Windows-x64.zip**. The automatic **Source code** downloads are for developers.
2. Extract the ZIP. Open `KambinganLedger.exe` on Windows 10 or 11 x64. The local dashboard opens in your browser. Keep one dashboard open or minimized.
3. In PoE 2, use windowed or borderless mode. Open your Currency tab, move the pointer off the items, and press **F8**. Check **Timeline** and resolve any review prompts.
4. Farm a few maps, put the loot in your stash, then capture the same tab again. If you track multiple tabs, scan each one at the beginning and end of the run.
5. In **Session → Edit**, select your strategy, enter your map count, and add expenses paid outside your tracked stash. Select **Finish session** to check prices and save the run to **History**.

The beta is unsigned. Windows may show an unknown publisher warning. Leave your security protections enabled. The ZIP includes a SHA-256 checksum. For the full walkthrough, open **How to use** in the dashboard.

## Reading the numbers

| Metric | What it measures |
| --- | --- |
| Tracked wealth | The latest estimated value of every priced item you scanned, including your Divine Orbs. |
| Net profit | The value of stack changes, plus your adjustments, minus outside costs. Unpriced items are excluded. |
| Net Div/h | Net profit divided by elapsed hours from the first snapshot to the last, including idle time. |
| Consistent Div/h | The rate after removing gains from jackpot drops at your selected cutoff. |

**Example.** You start with 56 Divines and finish with 62. Other stacks gain 5 Div in value. If you spent 1 Div outside the tracked tabs, you earned 10 Div net in 30 minutes, or **20 Div/h**. If a purchase already reduced a tracked balance, leave it out of outside costs.

## What you can track

- **Stash screenshots** — Currency, Fragments, Expedition, Ritual, Delirium and Abyss, plus normal and quad grids. Review unidentified items and uncertain counts. You can also import screenshots or paste with **Ctrl+V**.
- **History and Analytics** — Compare strategies, see profit breakdowns, and revalue completed runs at current or saved prices.
- **Strategies** — Check waystones, full-use tablets, Atlas Masters, trade searches, Grand Mirror setup costs, market alerts and dry streak estimates. Forecasts depend on sample quality, market prices and your clear speed.
- **Community reviews** — Choose a 12-hour or 24-hour schedule, or check manually. The tray downloads supported guides. Open the dashboard to apply the results.
- **Optional local AI** — Install [Ollama for Windows](https://ollama.com/download/windows), run `ollama pull qwen3:4b` in PowerShell, then choose **Strategies → Local AI → Detect model → Enable reviews**. Check the cited passages before buying gear or supplies.
- **Optional Discord reports** — Enter your own webhook in Discord settings. Test the destination before enabling automatic reports.

## Common questions

**Why is Div/h blank?** The first scan sets a baseline. Scan the same priced stack again at a different time. Check for missing prices or identical timestamps in Timeline.

**Why did a scan miss an item?** Close tooltips, show the full stash grid, and retry. Check the review queue before accepting large changes. If F8 is unavailable, exit the old capture companion or use **Import screenshots**.

**Where are my runs?** Ledger saves them under `%LOCALAPPDATA%\Kambingan Ledger\Ledger.sqlite3`. Use **History → Back up history** before upgrading. Exit the old version from the tray, then start the new version under the same Windows account. **Restore history** replaces local runs and price overrides. Back up first.

**How do I close Ledger?** Right-click the crystal icon in the Windows notification area and choose **Exit**. Closing the dashboard leaves the tray app running.

## Privacy and bug reports

F8 captures the visible game client, including overlays. Hide private information before capturing. Recognition runs locally. Market and guide updates use public websites. Discord posts go to the channel you configure.

When [filing an issue](https://github.com/jsusim/Kambingan-Ledger/issues), include the Ledger version, display resolution, stash tab type, expected count and observed count. Crop or redact images. **Never publish a webhook URL, database, private history export or account credentials.**

## Support Kambingan Ledger

Kambingan Ledger is free to use. If it helps you plan a farm or track your earnings, you can [leave Dew a one-time tip on Ko-fi](https://ko-fi.com/dew0102) or [support Dew on Patreon](https://www.patreon.com/cw/Dew136). You can also help by reporting a missed item or sharing a reproducible bug.

## For developers

The [Windows host](native/) embeds the [dashboard](web/). See [BUILD.md](BUILD.md) for the Linux toolchain and [tests](tests/) for verification. From the repository root, run

```sh
bash tests/check.sh
```

The suite builds `native/build/KambinganLedger.exe` and checks the ledger, scanner, guides and native interfaces with fixtures. Live Windows capture, external services and real model inference still need testing. See the [changelog](web/changelog.js) for release history.

Kambingan Ledger is an independent community project. It is unaffiliated with Grinding Gear Games.
