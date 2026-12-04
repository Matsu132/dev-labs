# Explain OTLP success, warnings and rejected rows

A saved HTTP 200 can be full success, warning-only, or partial rejection. For this normalized trace example, the presence of partialSuccess changes the interpretation. An absent partialSuccess is full success, a zero rejected count with a warning is warning-only, and a positive rejected count is partial rejection. For a populated partialSuccess, do not treat the response as a whole-batch retry signal. Ignore transport failures in this exercise.

[Primary specification](https://opentelemetry.io/docs/specs/otlp/#otlphttp-response). The fixtures are deliberately synthetic and use only the stated fields; they are not protocol-wide validation. Run `node --test docs/dec4-otlp-partial-success/cases.test.mjs`.
