# Kambingan Ledger Desktop 1.4

See START-HERE.txt for setup, privacy and migration. This source distribution contains no player data or working Discord credentials. It builds the desktop application without the web server, npm packages, ChatGPT or an account.

## Build on x86-64 Linux

Use a current Python 3, Node 22+ and GCC with GNU binutils including the i386pep linker target. The verification environment used Python 3.12.16, GCC 14.2.0, GNU binutils 2.44 and Node 24.24.0. Use a UTF-8 locale and keep LF line endings.

```sh
python3 build.py
sha256sum native/build/KambinganLedger.exe
```

The script embeds the local HTML, styles and JS in the executable. It verifies the script hash policy, Windows GUI format, relocation records, resources and imported symbols. The generated native/bundle.h and native/build directory can be removed after building. To compare a clean build, use the checksum provided with the Windows package. Different toolchain versions can produce different binaries.

## Run automated checks

Install the Linux SQLite shared library libsqlite3.so.0 and Bash in addition to the build tools. From the source folder run

```sh
bash tests/check.sh
```

To check a private JSON export too, supply its absolute path as the first argument. The optional import test uses a temporary in-memory database. Tests use simulated Windows interfaces, market data and Discord delivery. No Windows machine or network is required for the suite.

## Desktop components

- native/main.c starts the tray application and dispatches local requests.
- native/server.h binds an ephemeral loopback port. The launch URL supplies a per-launch token in the fragment. The UI removes the fragment. All data requests require the token.
- native/storage.h uses Windows SQLite with revision checks and retains 12 committed versions. It protects the optional webhook with Windows DPAPI. The farming database and exported JSON are not encrypted by the application.
- native/hotkey.h and native/capture.h handle the foreground game check and in-memory screenshot queue.
- native/network.h restricts outgoing requests to fixed market, GitHub and public guide endpoints and the configured Discord destination.
- web/ contains the scanner, ledger, UI, guides, analytics, reporting and migration code. web/desktop-start.js loads state before the rest of the bundle. web/recovery.js validates a backup before a replacement.
- Tests use fictitious webhook strings. No personal webhook is a build input.

## Desktop v1.4

- The v1.4 Windows build is 1.4.0.1. The manifest sets the numeric build. The build script uses it for the executable file version and derives the public product version from it. Users upgrading from an older build keep their saved update filters. New installations check stable releases by default.
- Bump `KL_STORAGE_RELEASE` in `native/storage.h` for every desktop version, together with the manifest, release tag, user agents, dashboard, docs and changelog. Older releases had SQLite user_version 0. The main state stays readable when an upgrade snapshot fails. New state writes are blocked until a successful retry. `Backups.sqlite3` is a separate local archive. It stores committed documents, excluding auxiliary data such as the protected webhook. It shares the same physical disk, so keep separate exports.
- `web/scan-review.js` stores unresolved data against snapshot IDs. `web/pause.js` controls break recording, while `web/ledger.js` bounds the calculations to the observed session. Recovery validates both structures. Archived price snapshots are preserved.
- `web/updates.js` compares the 30 most recent public releases, accepts vMAJOR.MINOR or vMAJOR.MINOR.PATCH with an optional beta suffix and requires an uploaded Kambingan-Ledger Windows-x64 ZIP. The official release link is constructed locally from the validated tag. Only an explicit click leaves the app. Automatic release checks can post a fixed signal to the authenticated local endpoint `/updates/notice`. The tray thread requests a silent Windows notification with static text. The dashboard records the last notified tag, honors a 24-hour reminder or a skipped release and retains its own banner if the tray request fails. `web/bug-report.js` produces a local allowlisted template. No support destination receives data automatically.
- Guide revisions follow [the reviewed data workflow](data/README.md). The app reads `data/strategy-guide-v1.4.json` on the public main branch. The guide and release endpoints are independent. A missing file leaves the bundled guide or the last compatible saved revision available.

## Discord session delivery

The automatic path requires a saved Windows webhook and a separate affirmative setting for session reports. A test with a new URL uses /once. Saved tests and reports use /post. The native client identifies itself to Discord, requests wait=true and requires HTTP 200 with a top-level message ID in the response for confirmation. It discards the ID. It returns a small local acknowledgement or numeric diagnostics for the connection stage, WinHTTP error, HTTP status, Discord error and retry delay when available. It never forwards the external message or credentials.

A queued session and its Pending marker are saved together before sending. Only the in-memory job created by an explicit finish can dispatch automatically. A stale marker on reopening offers manual retry. Confirmed sends cannot be retried from the automatic report control. Manually sending to the saved destination from the History preview resolves a failed report on success. Sharing to a one-time destination leaves its delivery status unchanged. The database keeps statuses outside exported run data.

The native fixture tests/webhook.c connects the local server parser and SQLite storage to fake DPAPI and WinHTTP implementations. tests/desktop.mjs exercises the packaged UI with simulated HTTP. For Windows QA, opt in using a dedicated test channel, restart, test the saved webhook with the URL blank, then finish a scanned run and compare History with the channel.

## Community updater

The existing tray process starts a background worker in native/community.h. It checks wall time every 30 seconds and wakes for user requests. It uses the fixed host and path list in native/community-sources.h. The network layer caps each public response at 2 MiB and never follows redirects. Only the latest batch of pages is available in process memory. The dashboard reads it through authenticated loopback requests with the batch identifier, validates each source and saves the cleaned cache before acknowledging the batch.

The schedule and parsed data have distinct SQLite auxiliary keys 4 and 3. Keys 1 and 2 continue to hold the market cache and protected webhook. No new history migrations, account identifiers or auto-start tasks are required. A rejected page leaves its old result in place. Total failure schedules a retry in one hour. Restart after an interrupted check permits another attempt after five minutes. A fully closed program cannot poll.

The source list in web/community-data.js must match the native list. Tests compare each key and URL. Regional parsers live in web/community-intl.js. The matched sample parser in web/community-samples.js requires known inputs, item sets, quantities and source context. web/community.js verifies saved records and derives trade filters from validated numeric targets. web/community-ui.js presents separate publisher estimates, guide discovery, the last 36 changes and status for every endpoint. No third-party script, raw markup or remote trade query is executed.

The source list targets Conquerors of Wraeclast, version 1.0. Check real page structure, patch, league and source terms when extending the parsers. Update tests and recheck slot counts, route types, costs, elapsed time, jackpot settings and price-only alerts before admitting another matched sample. The estimates never use another publisher's headline rate as a loot sample.

## Optional local research

The user enables this feature under Strategies → Local AI. The local dashboard checks for a new validated community batch, with a 30-hour freshness limit. The dashboard can catch up on reopening. The tray worker retains its existing source list and cadence. If a full restart lost the original pages before analysis, an enabled automatic review can request a replacement after the community cooldown.

- Native POST /research accepts only the five fixed HTTPS pages and strict article paths on Farm of Exile, POE2WAY and Exiles Base in native/research.h. It uses the public transport with redirects disabled. There is a single extra fetch at a time. The UI requests extra pages at least 1.5 seconds apart.
- web/ai-research.js ranks plain text passages per route. It uses up to six original pages from the tray batch, five additional route references and twelve freshly discovered articles. It rejects mismatched topics, unsafe instructions, old tiers and unsupported links. A missing match gets no AI recommendation.
- web/ai.js passes bounded excerpts, guide fields and public reference calculations to a local model. GuideForecast.marketRows(snapshot, false) uses public samples only and permits the validated community count updates. Market alerts retain their fixed basket. Personal cost and pace settings are used only in the dashboard comparison.
- native/ollama.h is the only AI transport. GET /ai/models and POST /ai/analyze require the same local token as other privileged actions. They call only the tags and chat endpoints on 127.0.0.1 port 11434, without a proxy or redirects. The native code constructs a fixed JSON request using a supported local Qwen3 tag. No arbitrary URLs, tools, shell execution or model installation are available to the model.
- Reviews run serially. A stopped request may finish, but its answer is discarded. Each result requires a known choice, a valid decision, bounded text and up to three numeric citations into the supplied passages. Ledger resolves all display and trade URLs. These checks cover structure and references. Factual accuracy still needs user review. Model text cannot set a price, generate a trade URL, send a message or change a ranking.
- The latest evidence, progress, preferences and reviews use SQLite auxiliary key 5. The database has no schema change. The existing state, history, price cache, webhook, guide data and scheduler remain separate. A timeout, patch mismatch or missing evidence leaves the baseline usable. A desktop history export does not include the AI cache.
- tests/research.mjs covers supported route families with fixtures. tests/ai.mjs uses the generated desktop bundle, simulated price outage and model replies. tests/research.c and tests/ollama.c exercise the actual native functions with mock HTTP calls. Run the full suite with bash tests/check.sh.

Windows QA should test model discovery and a real review, pause during a call, switch models, open source links, restart the app, verify resumption, and run through a complete automatic interval. Compare the excerpts and advice for each language. Make sure missing guides and invalid replies leave forecasts unchanged. Install instructions are in START-HERE.txt.

## Windows release checks still required

Test upgrades from disposable v1.2, v1.3 Beta 3 and v1.3 stable profiles, recover a saved copy, and compare balances. Verify an obstructed slot and a recorded break across relaunch. Preview a bug report and check the clipboard for private data. Exercise update switches offline and against public release and guide endpoints when available. On an automatic check with a newer Windows release, verify one notification with the dashboard minimized. Reopen, confirm the banner persists without repeat pop-ups, then test reminder, skip and disabling tray notifications.

On Windows 10/11 x64, launch the EXE under a regular user account. Confirm dashboard startup and tray reopening. Verify restore and persistence after a full exit. Try F8 with the game focused, duplicate scans and a non-game foreground window. Check the game at different resolutions. Verify price timestamps with a connection and warnings offline. Use a private test destination for optional Discord delivery. Check the report before enabling automatic sends. In Strategies → Community confirm each response under Source status, switch schedules, restart, and confirm the saved interval and last matches. Check one unattended tray cycle and offline recovery with a real network connection. The included binary is unsigned.

## Original website

The independent original website archive is Kambingan-Ledger-Web-Source-v0.36.zip, based on commit a1c47c1ee8af8a49c52e1333d6461a0cd5438974. web-v0.37-history-export.patch records the later website export feature in commit 2c0d321e09216aaed7729f2702c60d82b447f0f0. To reproduce that website source, apply the patch with `git apply` from the extracted v0.36 website root. It is separate from the desktop build. Hosting, private settings, player data, credentials and scheduled work are not included.
