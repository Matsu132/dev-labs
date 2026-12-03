# OpenTelemetry Span Trace Check

Local lint for a **saved, normalized synthetic** span fixture. No live
instrumentation, collectors, export endpoints, or OTLP decoding are involved.

```sh
npm test
npm run check -- examples/spans.json
```

A fixture contains a `spans` array. Each span has `traceId` (32 hex digits),
`spanId` (16 hex digits), optional `parentSpanId` (16 hex digits), a nonempty
`name`, and `startTimeUnixNano` / `endTimeUnixNano`. IDs are nonzero and
compared without case differences. Timestamps are unsigned 64-bit integers
encoded as decimal strings, compared exactly rather than as floating point.
These conventions are guided by the [OpenTelemetry Trace API](https://opentelemetry.io/docs/specs/otel/trace/api/)
and [the OTLP JSON mapping](https://opentelemetry.io/docs/specs/otel/protocol/otlp/#json-protobuf-encoding).

To check a tool span, set the fixture flag `mcpToolCall: true` and optionally
include the opaque string `attributes.correlationId`. At least one different
span ID in the same trace must share it. This is a local fixture convention,
not a universal OpenTelemetry/MCP semantic-convention assertion.
Other attributes are ignored.

- `MISSING_PARENT`: related parent does not exist in the same trace.
- `DUPLICATE_SPAN`: another row in that trace has the same span ID.
- `END_BEFORE_START`: end timestamp precedes start.
- `OUTSIDE_PARENT_INTERVAL`: a child interval lies outside its parent's.
  Equal boundaries pass. This is a **local lint policy**, not an OpenTelemetry
  validity rule: asynchronous or partial traces can legitimately fail it.
  Skip this check if the parent is ambiguous or either interval is reversed.
- `ORPHAN_TOOL_SPAN`: no matching correlation on a distinct same-trace span.
- `INVALID_FIXTURE`: the fixture cannot be read or its projection is invalid.

Findings contain only a code and zero-based row (or `null` for a fixture
error). IDs, timestamps, names, attributes and paths are never printed.
Limit: 1 MiB of regular UTF-8 JSON, 2,000 spans and 128 characters per
correlation ID. Exit 0 is clean, 1 means findings, 2 means invalid input.
