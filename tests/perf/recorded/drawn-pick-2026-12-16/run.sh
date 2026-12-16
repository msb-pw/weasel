#!/bin/bash
# run.sh <rounds> <side>...: hit-test.bench.ts, the sides alternating. Run from the repo root of a throwaway tree: it
# replaces packages/core/src with each bench-variants/<side>.tgz, a tar of that folder.
set -euo pipefail
rounds=$1; shift
out=$PWD/bench-out; mkdir -p "$out"
vs=("$@"); total=$((rounds * ${#vs[@]})); n=0
for i in $(seq 1 "$rounds"); do
  for k in "${!vs[@]}"; do
    v=${vs[$(( (k + i) % ${#vs[@]} ))]}
    n=$((n + 1)); echo "run $n/$total: $v $i"
    rm -rf packages/core/src; tar xzf "bench-variants/$v.tgz"
    node tests/perf/bench.mjs --out "$out/$v-$i.json" tests/perf/bench/hit-test.bench.ts > "$out/$v-$i.log" 2>&1 || { tail -40 "$out/$v-$i.log"; exit 1; }
  done
done
rm "$out"/*.log
