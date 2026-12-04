# Distinguish a zero metric point from no recorded value

No recorded value marks a missing series observation, not a recorded numeric zero. This normalized fixture uses a boolean named noRecordedValue rather than asserting the raw OTLP bitmask layout. Preserve the timestamp; ignore the sample value when the marker is set. With no marker set, numeric zero is an actual point. Unrecognized input is not a zero.

[Primary specification](https://opentelemetry.io/docs/specs/otel/metrics/data-model/#no-recorded-value). The fixtures are deliberately synthetic and use only the stated fields; they are not protocol-wide validation. Run `node --test docs/dec4-otel-norecorded/cases.test.mjs`.
