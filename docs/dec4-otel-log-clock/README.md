# Keep event and observation time distinct in saved log examples

Retain both clocks if a format supports them. When a target can carry only one timestamp, the logs data model recommends Timestamp when present, and otherwise ObservedTimestamp. This synthetic normalized inventory uses nanoseconds as strings and never converts them to floating-point values. Both absent stays unknown; the sample does not assume clock synchrony.

[Primary specification](https://opentelemetry.io/docs/specs/otel/logs/data-model/#field-observedtimestamp). The fixtures are deliberately synthetic and use only the stated fields; they are not protocol-wide validation. Run `node --test docs/dec4-otel-log-clock/cases.test.mjs`.
