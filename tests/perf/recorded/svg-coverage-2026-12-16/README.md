# SVG read and write, before and after coverage tables (2026-12-16)

One fleet node (teitou), one job with the node to itself: runs alternating sides, `base` the sources of `registry` and `svg` at
322c0b69b2 and `branch` those with the tables. The cases are in `tests/perf/bench/svg-coverage.bench.ts`. From the repo root:

    onto do --kind bench --solo … --out svg-ab-out -- node tests/perf/recorded/svg-coverage-2026-12-16/ab.mjs 5

Rounds: `first` before a scene node's own fields were written, with no scene cases yet; `second` at a091e8e634, every case including the scene
ones, five a side; `third` at 9ad45246f1, `ab.mjs 15 ^a.document`. `node summary.mjs <round>` prints the rows of the format-coverage
spec's "Stage 5's measurement".
