#!/bin/sh
# The long checks, one after the other, on a copy, so you can go on editing.
#   tools/checks.sh solo coop four finds fresh      results in /tmp/checks/<name>.log, last line END
# Playwright: npm i in tests/, or PLAYWRIGHT=/path/to/playwright. Never two at once: each game takes 2 to 3 GB
set -e
cd "$(git rev-parse --show-toplevel)"
out=/tmp/checks
rm -rf "$out"; mkdir -p "$out/game"
cp -r assets builds.json docs index.html src styles tests tools vendor "$out/game/"
cd "$out/game"
for t in "$@"; do
  node "tests/$t.mjs" > "$out/$t.log" 2>&1 || true
  echo END >> "$out/$t.log"
  grep "FAIL\|passed\|failed\|Error" "$out/$t.log" | sed "s/^/$t: /" || true
done
