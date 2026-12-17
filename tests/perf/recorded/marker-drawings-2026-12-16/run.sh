#!/bin/sh
# before.mjs and after.mjs are packages/renderer/src/markerStrokes.bench.ts bundled (esbuild, platform node) from each tree.
# Both trees, alternating, five runs a side, in one job on one node.
cd "$(dirname "$0")" || exit 1
for i in 1 2 3 4 5; do
  node before.mjs --label before --out runs.jsonl || exit 1
  node after.mjs --label after --out runs.jsonl || exit 1
done
