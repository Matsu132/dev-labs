# Preserve resource identity and instrumentation scope separately

A Resource describes the entity that generated the data; InstrumentationScope describes the scope that emitted the record. Keep service labels and instrumentation library labels in separate columns. A missing instrumentation scope stays unknown rather than inheriting the service name.

[Primary specification](https://opentelemetry.io/docs/specs/otel/logs/data-model/#field-instrumentationscope). This is an offline exercise with synthetic data; no exporter or runtime SDK is used.

`node --test docs/dec4-otel-log-scope/check.test.mjs`
