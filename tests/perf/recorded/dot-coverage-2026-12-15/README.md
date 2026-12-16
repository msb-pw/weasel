# DOT read and write, before and after coverage tables (2026-12-15)

One fleet node (teitou, M5 Max), one job: eight runs a side in alternating order, `base` the sources of `registry`,
`diagram` and `diagram-formats` at d383b394d3 and `branch` those with the tables and vocabularies. From the repo root:

    onto do --kind bench … --out dot-ab-out -- node tests/perf/recorded/dot-coverage-2026-12-15/ab.mjs

The node carried a load average of 12 to 20 on 18 cores, so a run's median moves by up to 2×; compare the two sides'
medians of medians. 2,500 shapes and 2,500 connectors (`tests/perf/bench/dot-format.bench.ts`):

| | base, median of 8 medians | branch | quietest 4 runs each |
|---|---|---|---|
| read | 20.8 ms | 19.5 ms | 17.7 ms, 17.4 ms |
| write | 4.99 ms | 4.00 ms | 4.20 ms, 3.77 ms |

The first version of the branch wrote 10% slower (msb-uai, 4 runs a side): one property read per lossy field per item.
Computing the default styles once and each connector's style once fewer times paid for it.
