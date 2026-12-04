---
name: performance-regression-runbook
description: Investigate a measured slowdown or resource-use regression with a stable baseline, noise-aware Git bisection, differential profiling, and a repeatable fix check. Use for local benchmarks and synthetic workloads.
---

# Performance regression runbook

Use a trusted local checkout, an offline benchmark, and synthetic or approved
non-sensitive fixtures. Keep the benchmark and classifier outside the
commits being tested. Do not run unreviewed checkout scripts, collect live
profiles, access the network, or change deployed systems.

## 1. Define the regression

Record good and bad revision IDs or release windows, workload input and
concurrency, metric, units, and the direction that is worse. Pick the metric
that reflects the symptom (e.g., p95 latency, throughput, CPU per operation, or
allocations per operation). State the absolute and relative effect against the
good median. If the baseline is zero, report only the absolute change.

## 2. Establish a trustworthy baseline

- Hold hardware, OS/runtime, build mode, dependencies, concurrency, input seed,
  and cache policy constant. Record them. Separate cold-start measurements
  from steady state. Warm up separately and discard warmup samples.
- Measure several independent runs per revision; restart or reset between runs
  as appropriate. Alternate or interleave good and candidate runs under the
  same conditions to expose time drift. For tail latency, collect enough
  requests per run; summarize the spread of the per-run p95s, not of pooled
  requests from unlike runs.
- Use the median and a stated spread such as the interquartile range (IQR).
  Establish a directional noise floor from repeated good-versus-good blocks
  before testing candidates. State the minimum meaningful degradation and
  predefine the repeat budget and decision thresholds. If the known bad will
  not reliably separate from the good, stabilize the harness before bisecting.

## 3. Bisect on repeated benchmark evidence

Validate the classifier against both endpoints before starting. At each
candidate, repeat the baseline protocol. Call it good only if the result is
consistently within the baseline tolerance. Call it bad only if degradation
is consistently outside the predeclared bad threshold. An overlap, unstable
control, or untestable revision is inconclusive; repeat up to the agreed limit,
then skip it. Do not label a failed build or one slow sample bad.

Use a disposable local checkout with locally available dependencies. With
`git bisect run`, return `0` for a confirmed good result, `1` for a confirmed
regression, and `125` for an untestable/inconclusive commit. For a broken
harness that invalidates the session, abort rather than classifying revisions.
If Git reports multiple possible first bad commits, keep that uncertainty
and remeasure the interval rather than naming a culprit. Save the bisect log
before `git bisect reset`. See the [official Git manual](https://git-scm.com/docs/git-bisect).

Bisect assumes a meaningful good-to-bad boundary. If intermediate releases
repeatedly cross it or the effect accumulates in small increments, benchmark
several ordered releases under the same protocol and report a trend or
multiple breaks rather than a single introduction commit.

## 4. Profile the delta

Capture good and bad profiles with the same workload, runtime options,
profiling mode, symbolization, and sampling configuration. Normalize to an
appropriate denominator, such as completed operations; also record the total
cost. A fixed-duration normalized share alone can hide a broad slowdown.
Compare matching call paths or stacks, rank by signed change, and record
which denominator and profile type you used. Use a differential flame graph
or a small ranked list of deltas. Confirm important deltas across repeats.
The hottest frame in both profiles is not necessarily what changed. See
[Brendan Gregg's differential flame graphs](https://www.brendangregg.com/blog/2014-11-09/differential-flame-graphs.html).

## 5. Classify and test the cause

Distinguish a new hot path, increased cost on an existing path, allocation or
GC growth, lock contention, I/O or additional round trips, and lost caching.
Choose one local experiment that changes the suspected cause while keeping
everything else fixed. Prefer evidence appropriate to the signal (e.g.,
allocation profiles for allocation growth, local wait metrics for locks,
and stubbed call counts for round-trip hypotheses). Verify functional output
and do not equate correlation in the profile with causation.

## 6. Fix, verify, and preserve the baseline

Re-run good, bad, and fixed versions with profiling off and the original
measurement protocol. Report medians, spread, and signed deltas against both
endpoints. Declare recovery only if the observed difference from good is
consistently within the established noise floor, and functional checks pass.
If recovery is partial or evidence is insufficient, say so. Save sanitized
environment notes, benchmark recipe, per-run aggregates, thresholds, revision
IDs, and the result with the baseline for the next maintainer.

See the [synthetic worked example and evidence record](references/example.md).
