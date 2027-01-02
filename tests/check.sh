#!/usr/bin/env bash
# Run from the unpacked project. A path to a real history export is optional.
set -eu
cd "$(dirname "$0")/.."
python3 build.py
node tests/desktop.mjs
if [ "$#" -gt 0 ]; then node tests/desktop.mjs "$1"; fi
node tests/market.mjs
node tests/intl.mjs
node tests/samples.mjs
node tests/community.mjs
node tests/research.mjs
node tests/ai.mjs
node tests/guide-sync.mjs
node tests/backups.mjs
node tests/pause.mjs
node tests/v13.mjs
node tests/smart-header.mjs
node tests/grid-noise.mjs
node tests/custom-match.mjs
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for suite in storage hotkey market-network webhook community-net server ollama research; do
  gcc -Inative -std=gnu11 -O2 -ffreestanding -fno-builtin -fshort-wchar -ffunction-sections -fdata-sections -Wl,--gc-sections "tests/$suite.c" -l:libsqlite3.so.0 -o "$tmp/$suite"
  if [ "$suite" = storage ] && [ "$#" -gt 0 ]; then "$tmp/$suite" "$1"; else "$tmp/$suite"; fi
  echo "$suite passed"
done
