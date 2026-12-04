# Saved MCP stdio cancellation check

Run `node index.mjs fixture.json` on Node 26.14.0 or a later Node 26 release. Supply a bounded synthetic JSON fixture only. The checker reads it and never sends a cancellation, starts a service, or monitors activity.

```json
{"version":"2026-07-28","transport":"stdio","ordered":true,"fromSessionStart":true,"rows":[{"type":"request","direction":"client_to_server","requestId":"example"},{"type":"cancel","direction":"client_to_server","requestId":"example"},{"type":"response","direction":"server_to_client","requestId":"example"}]}
```

Normalize saved client requests, matched terminal response observations, and client `notifications/cancelled` to the three row kinds. [MCP 2026-07-28 cancellation](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/cancellation) correlates stdio client cancellation to a previously issued, believed-active request. Only one client/server timeline is supported. String and safe integer IDs differ; completed IDs may be reused. Mark `ordered` false if chronology cannot be trusted, and `fromSessionStart` false if the beginning is absent. With uncertain order, a missing request in a partial timeline, or ambiguous duplicate requests, cancellation targeting is not inferred. A response to one of several duplicated request IDs does not identify which request ended; the ambiguity remains until all observed pending duplicates for that ID are accounted for.

The report distinguishes an active match, unknown request, known completion, and uncertain order. Matching does not prove processing stopped or preclude a response; cancellation itself does not clear pending state. Server-originated cancellation and subscription teardown are outside scope and noted separately. Errors are association findings in the declared fixture, not judgments on concurrent real-time races. HTTP closing, cancellation reasons, other messages and request payloads are not inspected.

One regular UTF-8 input file, up to 256 KiB and 2048 rows. Output contains only fixed codes, levels, and zero-based row indexes. Exit 0 notes/no errors, 1 association or direction errors, 2 invalid input. Tests: `node --test`.
