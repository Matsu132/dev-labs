# Saved OTLP attribute cardinality check

Inspect one bounded synthetic metric stream and collection cycle. In [OpenTelemetry Metrics SDK cardinality limits](https://opentelemetry.io/docs/specs/otel/metrics/sdk/#cardinality-limits), the limit bounds points in a collection cycle; an overflow point folds measurements which could not get their own aggregator. This tool checks only observed distinct sets, not whether an SDK configured a limit correctly or how many original sets contributed to overflow.

```sh
node packages/otel-attribute-cardinality-check/check.mjs packages/otel-attribute-cardinality-check/examples/valid.json
node --test packages/otel-attribute-cardinality-check/test/check.test.mjs
```

On Node 26.14.0, supply one explicit regular UTF-8 JSON fixture (max 256 KiB). Use an integer `limit` (1–1,000,000) and `points` (0–4,096 observations), each containing an `attributes` array up to 32 entries of `{key,type,value}`. This bounded projection uses only scalar types: `string` (up to 512 characters), `bool`, finite `double`, and `int` (safe JSON integer or canonical decimal string within signed int64). Keys are nonempty (up to 128 characters), cannot contain control characters and must be unique per point. Attribute order does not affect identity; declared types do. Numeric and string encodings of the same exact `int` are equivalent.

The reserved overflow set is exactly one attribute, `{"key":"otel.metric.overflow","type":"bool","value":true}`. Duplicate observations and malformed markers are separate findings. The limit comparison counts unique valid ordinary sets plus that single valid overflow set, if present. Invalid points are excluded; if the valid observed count is not over the limit but invalid points exist, the comparison is indeterminate. The report does not reject an overflow point merely because few other points were included. Partial captures do not imply actual usage below the limit.

Output gives fixed codes, counts, booleans and one-based record positions only, never keys, values, metric names, or paths. Exit 0 means no findings in the saved projection; 1 means findings; 2 means unreadable/invalid input. No collection, network, aggregation of actual metric values, histogram math, temporality or runtime policy changes.
