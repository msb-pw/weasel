#!/bin/sh
# The warm and box cases again, with a control: the before tree run as a third side. The order turns each round.
cd "$(dirname "$0")" || exit 1
run() { node "$1.mjs" --label "$2" --only "^5000 (no marker|built-in).*(warm|box)" --samples 60 --out runs-2.jsonl || exit 1; }
for i in 1 2 3 4; do
  run before before; run after after; run before control
  run after after; run before control; run before before
  run before control; run before before; run after after
done
