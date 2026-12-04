# MCP progress contract check

`node index.mjs fixture.json` on Node 26.14.0 or a later Node 26 release. Validate an ordered, synthetic saved trace, not raw network messages. Only one explicitly supplied regular UTF-8 JSON file is read. Never provide private identifiers, and do not capture or send live traffic.

The [MCP 2026-07-28 progress contract](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/progress) correlates optional notifications with active requests by token. Normalize a request's ID and optional progress token to `{"type":"request","id":"fixture-a","token":1}`; a received notification to `{"type":"progress","token":1,"progress":0.5}`; and an observed terminal response to `{"type":"complete","id":"fixture-a"}`. Include records in observed order. Strings (up to 256 characters) and safe integers are kept distinct. Progress is finite and may be fractional. Optional total and message fields are not evaluated.

Codes: `DUPLICATE_ACTIVE_TOKEN`, `UNKNOWN_PROGRESS_TOKEN`, `PROGRESS_AFTER_COMPLETION`, `PROGRESS_NOT_INCREASING`, `DUPLICATE_ACTIVE_REQUEST`, and `COMPLETION_WITHOUT_REQUEST`. A duplicate token never displaces its first active owner. Reuse after completion is permitted; once reused, a token alone cannot distinguish a delayed notification from the new request's notification. Requests may produce no progress, and the trace may end before all requests finish.

The report includes fixed codes and zero-based row indexes only, never token/ID values, progress measurements, or text. Limits are 256 KiB and 2048 rows. Exit 0 no findings, 1 findings, 2 malformed/out-of-profile input. No runtime network, dependencies or server execution.
