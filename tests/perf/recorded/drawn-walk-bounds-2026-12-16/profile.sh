#!/bin/bash
# profile.sh <side>...: a CPU profile of each copying case alone, by side, summed by function with profile.mjs. Run as run.sh is.
set -euo pipefail
here=$(dirname "$0"); out=$PWD/bench-out; rm -rf "$out"; mkdir -p "$out"
pkgs="core export svg minimap symmetry"
cfg=tests/perf/vitest.scene-prof.config.ts
trap 'rm -f $cfg' EXIT
for v in "$@"; do
  for p in $pkgs; do rm -rf "packages/$p/src"; done; tar xzf "bench-variants/$v.tgz"
  for c in "selection 100 groups of 8 copies: groups" "region svg 100 groups of 8 copies: 1%"; do
    d="$out/$v-${c%% *}"
    sed "s#execArgv: \[#execArgv: ['--cpu-prof', '--cpu-prof-interval=200', '--cpu-prof-dir=$d', #" tests/perf/vitest.scene-bench.config.ts > $cfg
    VIS_GROUPS=bounds VIS_ONLY="^$c$" VIS_SAMPLES=600 WEASEL_PERF_OUT="$out/$v.json" npx vitest run --config $cfg tests/perf/scene/visibility.bench.ts > /dev/null
    echo "== $v: $c"
    node "$here/profile.mjs" "$d" | tee "$out/$v-${c%% *}.txt"
    rm -rf "$d"
  done
done
