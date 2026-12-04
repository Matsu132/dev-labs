# Keep same-named metrics from different scopes separate

Comparable labels must use the same Resource and Scope as well as the metric name. The sample deliberately isolates those three fields; it is not a complete series identity because actual type, unit, point attributes and other properties can matter. Two labels can match even when their values differ; different scopes or resources keep them separate.

[Primary specification](https://opentelemetry.io/docs/specs/otel/metrics/data-model/#opentelemetry-protocol-data-model). This is an offline exercise with synthetic data; no exporter or runtime SDK is used.

`node --test docs/dec4-otel-metric-stream-scope/check.test.mjs`
