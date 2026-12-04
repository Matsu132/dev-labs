# Worked example (fabricated data)

The fixture is an in-memory parse-and-format workload with a fixed seed and
concurrency of one. The metric is per-run p95 latency in milliseconds (higher
is worse). Each scored run processes the same number of operations after
warmup; no requests leave the process. Use the same pinned runtime, host,
release-equivalent build, and warm-cache policy throughout.

| Revision | Seven run p95s (ms) | Median (ms) |
| --- | --- | ---: |
| good | 99, 100, 101, 100, 99, 101, 100 | 100 |
| bad | 118, 120, 119, 121, 120, 119, 122 | 120 |
| fixed | 100, 101, 100, 102, 100, 101, 99 | 100 |

The regression is +20 ms (+20%). Using the median-of-halves convention that
excludes the median, the IQR intervals are [99, 101], [119, 121], and [100, 101].
The fixed revision recovered 20 ms from bad and is 0 ms from good.

In this teaching example, independent preflight good-versus-good blocks
suggest a 3 ms noise floor, and degradation of more than 6 ms is practically
material. At each candidate, collect a good control and a candidate block
of seven runs, interleaved after warmup. Pair runs by collection order.
If the control has drifted outside its expected band, discard the block.
Call a block good only when its signed median paired delta and its paired-delta
IQR are wholly within [-3, +3] ms. Call it bad only when the median and
entire IQR are strictly above +6 ms. All other results are inconclusive.
Require two agreeing valid blocks with at most three attempted blocks; if
valid blocks conflict or the limit is reached without agreement, skip.
These illustrative thresholds are not a universal statistical test.

Independent CPU samples expressed as ms per 1,000 completed operations
leave the previously hottest grouping unchanged at 40 on both revisions,
while a formatting stack rises from 5 to 20 (+15). Investigate the latter:
restore the previous local memoization behavior as the only change, and
compare both functional results and latency against the saved baseline.
Do not treat the difference in CPU time as a direct accounting of p95 latency.

Save: good/bad/fixed revision IDs, benchmark revision and fixture seed,
environment and warmup/reset policy, sample order and counts, raw run
aggregates and spread convention, thresholds and skips, signed profile deltas,
targeted experiment, functional result, and whether recovery was full,
partial, or still inconclusive.
