#!/bin/sh
# The gesture-preview bench before and after `previewAdds`, five runs a side, alternating in one job on one node.
# `change.patch` is the change's diff of `packages/*/src` without its tests; it is reversed for each "before" run.
#   git diff <base> HEAD -- 'packages/*/src/*' ':(exclude)*.test.*' > tests/perf/recorded/preview-adds-2026-12-16/change.patch
set -e
here=tests/perf/recorded/preview-adds-2026-12-16
for i in 1 2 3 4 5; do
  git apply -R "$here/change.patch"
  npm run perf:bench -- --out "$here/before-$i.json" tests/perf/bench/gesture-preview.bench.ts
  git apply "$here/change.patch"
  npm run perf:bench -- --out "$here/after-$i.json" tests/perf/bench/gesture-preview.bench.ts
done
