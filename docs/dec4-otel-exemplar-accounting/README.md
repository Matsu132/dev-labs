# Show why exemplars are not extra metric observations

A histogram exemplar is already represented in the aggregate bucket counts, count, and sum; an exemplar of a Sum is already in its value. Use these observations to inspect an individual sample without adding it again. The exercises show identical aggregates with and without an exemplar, and a Sum whose aggregate is unchanged. No exporter or trace lookup is used.

[Primary specification](https://opentelemetry.io/docs/specs/otel/metrics/data-model/#exemplars). The fixtures are deliberately synthetic and use only the stated fields; they are not protocol-wide validation. Run `node --test docs/dec4-otel-exemplar-accounting/cases.test.mjs`.
