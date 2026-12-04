# Compare normalized log severity without inventing a level

Use SeverityNumber for ordering and keep the source wording separately. The parser in this normalized example does not infer a severity from SeverityText and does not apply a backend-specific default. Compare the explicit zero and the absent value.

[Primary specification](https://opentelemetry.io/docs/specs/otel/logs/data-model/#field-severitynumber). This is an offline exercise with synthetic data; no exporter or runtime SDK is used.

`node --test docs/dec4-otel-severity-range/check.test.mjs`
