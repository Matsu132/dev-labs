# Saved OTLP explicit histogram consistency check

Check a bounded synthetic aggregate before relying on its distribution. This is a projected fixture, not a complete OTLP export. It follows the [OpenTelemetry metrics data model](https://opentelemetry.io/docs/specs/otel/metrics/data-model/#histogram) and the [HistogramDataPoint field definitions](https://github.com/open-telemetry/opentelemetry-proto/blob/main/opentelemetry/proto/metrics/v1/metrics.proto) for the supported fields.

```sh
node packages/otel-explicit-histogram-check/check.mjs packages/otel-explicit-histogram-check/examples/valid.json
node --test packages/otel-explicit-histogram-check/test/check.test.mjs
```

Use Node 26.14.0. Provide one explicitly selected regular UTF-8 JSON file (up to 256 KiB) with `points` (0–256 objects). Each point has `count`, optional `explicitBounds`, optional `bucketCounts`, and optional `sum`. Counts accept nonnegative safe JSON integers and canonical decimal strings through unsigned 64-bit maximum; bucket totals use exact arithmetic. Bounds must be finite JSON numbers, strictly ascending (up to 256). A supplied distribution has one more bucket count than bounds, including its last unbounded bucket. If both lists are empty or omitted, this is a count-only point, not a failed distribution; no bucket total can be checked. Zero observations with explicit zero buckets are valid. An optional finite `sum` must be zero if `count` is zero.

Reports show counts of points and shape classes, fixed codes, and one-based positions. They do not expose metric names, input values, file paths, or underlying errors. Exit 0 means no findings in this profile, not full OTLP conformance or complete observations; 1 means point findings; 2 means invalid input or usage. No percentile estimation, exponential histograms, temporality, aggregation across points, export, or network access.
