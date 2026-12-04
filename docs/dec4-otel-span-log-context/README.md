# Distinguish trace-only logs from span references

A log with TraceId but no SpanId is correlated with a trace, not a particular span. Do not invent a span or treat an uncorrelated log as an error. This fixture classifies presence only, not ID syntax; a span-only record is reported distinctly rather than attached to a trace.

[OpenTelemetry log data model](https://opentelemetry.io/docs/specs/otel/logs/data-model/#trace-context-fields). Synthetic saved records only; no SDK or connections.

`node --test docs/dec4-otel-span-log-context/check.test.mjs`
