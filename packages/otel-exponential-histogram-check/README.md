# Saved OTLP exponential histogram check

Check the internal totals of explicitly normalized synthetic ExponentialHistogram points. The [OpenTelemetry Metrics Data Model](https://opentelemetry.io/docs/specs/otel/metrics/data-model/#exponentialhistogram) and [OTLP protobuf definition](https://github.com/open-telemetry/opentelemetry-proto/blob/main/opentelemetry/proto/metrics/v1/metrics.proto) separate the positive and negative bucket ranges from the zero bucket. This is not a complete OTLP or exporter validator.

```sh
node packages/otel-exponential-histogram-check/check.mjs packages/otel-exponential-histogram-check/fixtures/sample.json
node --test packages/otel-exponential-histogram-check/test/check.test.mjs
```

Supply one explicit strict UTF-8 synthetic JSON fixture (max 128 KiB), with `schemaVersion: 1` and up to 128 `points`. Each point supplies signed 32-bit `scale` and exact unsigned 64-bit `count` and `zeroCount`. Optional `positive` and `negative` blocks each have a signed 32-bit `offset` and up to 512 `bucketCounts`. Omitted sides contribute zero. Use nonnegative safe JSON integers or canonical unsigned decimal strings for exact counts through 2^64 − 1. Negative signs apply to the range, not to counts. The local profile also constrains implied bucket indexes to signed 32-bit. Sum positive, negative, and zero counts exactly, without wrapping. An inconsistent point has indeterminate population; consistent points distinguish empty, positive-only, negative-only, zero-only and mixed.

Reports contain only codes, population categories, sides and zero-based point ordinals. Exit 0 clean; 1 consistency finding; 2 invalid input. The checker does not handle attributes or raw OTLP envelopes, inspect ranges for a scale, estimate quantiles, merge or downscale metrics, query a backend, instrument a client, or export data.
