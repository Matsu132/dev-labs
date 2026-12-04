# Group logs by event name rather than localized body

Group the examples using their explicit event name, not the localized Body text. Two bodies can describe occurrences of the same named event. A row without an event name is left ungrouped instead of deriving a type from translated prose.

[Primary specification](https://opentelemetry.io/docs/specs/otel/logs/data-model/#field-eventname). This is an offline exercise with synthetic data; no exporter or runtime SDK is used.

`node --test docs/dec4-otel-log-event-name/check.test.mjs`
