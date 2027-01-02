# Reviewed strategy data

`strategy-guide-v1.4.json` is the source for the offline route notes. It is also the public data file that compatible desktop clients can read after a maintainer publishes an update to the repository’s main branch. Editing a website or creating a GitHub release does not automatically change it.

## Prepare a revision

1. Verify each change against the actual route, patch and original source. Keep counts, timing and setup restrictions with the same run. Avoid adding projected prices, hourly rates or assumed jackpots.
2. Update the affected notes or matched counts, increase `revision`, and set `date` to the review day in Manila using YYYY-MM-DD. Preserve the other entries. A correction to a published revision needs a new revision number.
3. From the project root, run `node data/build-guides.mjs` to regenerate the offline copy. Run `node tests/guide-sync.mjs` to check the file, trade searches, pricing and update behavior. Run the full test suite before distributing a desktop build.
4. Review the diff. Keep the JSON and generated offline copy together. These commands only write local files or run tests.

## Compatibility

Keep `strategy-guide.json` compatible with the 15 routes in v1.3. Only v1.4 uses the expanded `strategy-guide-v1.4.json`.

Schema 1 accepts Conquerors of Wraeclast on PoE 2 patch 1.0.x. The full UTF-8 file must fit in 65,536 bytes. It must contain exactly the 22 route IDs supported by v1.4, including `grand-chain` and `grand-chests`, each with seven plain text fields of 5 to 512 characters. Use T15 and T16 for endgame waystones. Markup, external addresses and extra keys are rejected.

The three count tables cover the existing City Expedition, Hive Colony and Ulaman Depths sources. Keep the same item names and units. The quantity bounds and minimum run sizes are defined in `web/community-samples.js`. Recheck the source if validation fails. A larger compatible direct sample takes precedence. For equal map counts, a direct check on or after the review date wins. Personal run history, custom baskets and overrides still take priority. Market alerts keep their fixed comparison basket.

The reviewed data can change written recommendations and these three public baskets. New route IDs, trade destinations, tablet recipes, game versions, valuation rules or additional source formats require code review and a new client build. The separate desktop Community checks still apply validated waystone filters. Downloaded advice stays out of the local AI prompt.

If the check fails, the client retains its last valid copy. A detected unsupported game patch suspends downloaded recommendations and restores the bundled reference. The app never needs a ChatGPT account for this check.
