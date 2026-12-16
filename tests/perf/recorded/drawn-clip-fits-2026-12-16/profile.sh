#!/bin/bash
# profile.sh <side>...: a CPU profile of each clip case that cost most, by side, summed by function with stage 4's
# profile.mjs. Run from the repo root of a throwaway tree, as stage 4's run.sh is.
set -euo pipefail
sums=tests/perf/recorded/drawn-walk-bounds-2026-12-16/profile.mjs
out=$PWD/bench-out; rm -rf "$out"; mkdir -p "$out"
pkgs="core export svg minimap symmetry"
cfg=tests/perf/vitest.scene-prof.config.ts
trap 'rm -f $cfg' EXIT
cases=(
  "selection 100 clip groups: every mark"
  "selection 100 clip groups: one mark, 1000 times"
  "content 100 clip groups of 8 copies, own boxes told apart"
  "region svg 100 clip groups of 8 copies: 1%"
)
for v in "$@"; do
  for p in $pkgs; do rm -rf "packages/$p/src"; done; tar xzf "bench-variants/$v.tgz"
  for k in "${!cases[@]}"; do
    d="$out/$v-$k"
    sed "s#execArgv: \[#execArgv: ['--cpu-prof', '--cpu-prof-interval=200', '--cpu-prof-dir=$d', #" tests/perf/vitest.scene-bench.config.ts > $cfg
    VIS_GROUPS=bounds VIS_ONLY="^${cases[$k]}$" VIS_SAMPLES=600 WEASEL_PERF_OUT="$out/$v.json" npx vitest run --config $cfg tests/perf/scene/visibility.bench.ts > /dev/null
    { echo "== $v: ${cases[$k]}"; node "$sums" "$d"; } | tee -a "$out/profiles.txt"
    rm -rf "$d"
  done
done
