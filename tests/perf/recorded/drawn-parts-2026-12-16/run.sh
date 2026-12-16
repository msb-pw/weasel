#!/bin/bash
# run.sh <rounds> <loader,loader> <side>...: alternates the sides, under Vite's module runner (`runner`) or Node's own
# imports (`native`). Run from the repo root of a throwaway tree: it replaces packages/core/src with each
# bench-variants/<side>.tgz, a tar of that folder. Here `before` is b7c2bf98f3, `first` the first attempt, `bool` that with
# one layer lookup a node, and `after` what landed. Each line of a .runs.jsonl is one bench run.
set -euo pipefail
rounds=$1; modes=$2; shift 2
out=$PWD/bench-out; mkdir -p "$out"
cfg=tests/perf/vitest.scene-bench.config.ts; native=tests/perf/vitest.scene-native.config.ts
sed -e "s#environment: 'jsdom',#environment: 'jsdom', experimental: { viteModuleRunner: false, nodeLoader: false },#" \
    -e "s#execArgv: \[#execArgv: ['--import', './tests/perf/bench/node-hooks.mjs', #" $cfg > $native
trap 'rm -f $native' EXIT
vs=("$@"); total=$((rounds * ${#vs[@]})); n=0
for i in $(seq 1 "$rounds"); do
  for k in "${!vs[@]}"; do
    v=${vs[$(( (k + i) % ${#vs[@]} ))]}
    n=$((n + 1)); echo "run $n/$total: $v $i"
    rm -rf packages/core/src; tar xzf "bench-variants/$v.tgz"
    for m in ${modes//,/ }; do
      c=$cfg; [ "$m" = native ] && c=$native
      VIS_GROUPS=${GROUPS_VIS:-small,closing,memory} WEASEL_PERF_OUT="$out/visibility-$m-$v-$i.json" npx vitest run --config $c tests/perf/scene/visibility.bench.ts
      [ -n "${NO_LOD:-}" ] || WEASEL_PERF_OUT="$out/lod-$m-$v-$i.json" npx vitest run --config $c tests/perf/scene/lod.bench.ts
      if [ -n "${PROFILE:-}" ]; then
        sed "s#execArgv: \[#execArgv: ['--cpu-prof', '--cpu-prof-dir=$out/prof-$m-$v', #" $c > tests/perf/vitest.scene-prof.config.ts
        VIS_GROUPS=small VIS_FRAMES=1500 WEASEL_PERF_OUT="$out/prof-$m-$v/vis.json" npx vitest run --config tests/perf/vitest.scene-prof.config.ts tests/perf/scene/visibility.bench.ts
        rm tests/perf/vitest.scene-prof.config.ts
      fi
    done
  done
done
