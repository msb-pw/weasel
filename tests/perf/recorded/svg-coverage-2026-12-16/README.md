# SVG read and write, before and after coverage tables (2026-12-16)

One fleet node (teitou), one job with the node to itself: five runs a side in alternating order, `base` the sources of `registry` and `svg` at
322c0b69b2 and `branch` those with the tables. The cases are in `tests/perf/bench/svg-coverage.bench.ts`. From the repo root:

    onto do --kind bench --solo … --out svg-ab-out -- node tests/perf/recorded/svg-coverage-2026-12-16/ab.mjs 5

`node summary.mjs first` prints the table in the format-coverage spec's "Stage 5's measurement".
