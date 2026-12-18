#!/bin/bash
# run.sh <rounds> <side>...: the `bounds` cases of scene/visibility.bench.ts, alternating the sides. Run from the repo root
# of a throwaway tree: it replaces five packages' src with each bench-variants/<side>.tgz, a tar of those folders. The
# last side named is left in place. Each line of a .runs.jsonl is one bench run.
set -euo pipefail
rounds=$1; shift
out=$PWD/bench-out; rm -rf "$out"; mkdir -p "$out"
cfg=tests/perf/vitest.scene-bench.config.ts
pkgs="core export svg minimap symmetry"
put() { for p in $pkgs; do rm -rf "packages/$p/src"; done; tar xzf "bench-variants/$1.tgz"; }
vs=("$@"); total=$((rounds * ${#vs[@]})); n=0
for i in $(seq 1 "$rounds"); do
  for k in "${!vs[@]}"; do
    v=${vs[$(( (k + i) % ${#vs[@]} ))]}
    n=$((n + 1)); echo "run $n/$total: $v $i"
    put "$v"
    VIS_GROUPS=${GROUPS_VIS:-bounds} WEASEL_PERF_OUT="$out/$v-$i.json" npx vitest run --config $cfg tests/perf/scene/visibility.bench.ts
    node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1]));console.log(JSON.stringify({side:process.argv[2],round:+process.argv[3],...r}))' "$out/$v-$i.json" "$v" "$i" >> "$out/runs.jsonl"
  done
done
put "${vs[${#vs[@]}-1]}"
