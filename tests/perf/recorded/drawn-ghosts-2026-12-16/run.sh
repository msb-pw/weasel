#!/bin/bash
# run.sh <rounds> <bench,bench> <side>...: alternates the sides under Vite's module runner. Run from the repo root of a
# throwaway tree: it replaces packages/core/src with each bench-variants/<side>.tgz, a tar of that folder. A bench is
# `ghost` or `visibility`. Here `before` is df79800ff6, `after` what the file's name says, and `unchecked` that without
# asking a ghost's alpha, its paint over children or its rung. GHOST_ONLY and VIS_GROUPS narrow them. Each line of a .runs.jsonl is one bench run.
set -euo pipefail
rounds=$1; benches=$2; shift 2
out=$PWD/bench-out; mkdir -p "$out"
vs=("$@"); total=$((rounds * ${#vs[@]})); n=0
for i in $(seq 1 "$rounds"); do
  for k in "${!vs[@]}"; do
    v=${vs[$(( (k + i) % ${#vs[@]} ))]}
    n=$((n + 1)); echo "run $n/$total: $v $i"
    rm -rf packages/core/src; tar xzf "bench-variants/$v.tgz"
    for b in ${benches//,/ }; do
      VIS_GROUPS=${VIS_GROUPS:-small,closing,memory} WEASEL_PERF_OUT="$out/$b-$v-$i.json" npx vitest run --config tests/perf/vitest.scene-bench.config.ts "tests/perf/scene/$b.bench.ts"
    done
  done
done
