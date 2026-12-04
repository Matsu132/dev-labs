# mcp-http-session-check

A dependency-free check of **synthetic saved** MCP Streamable HTTP session summaries. It only reads the one JSON fixture. It cannot capture traffic, authenticate, open a URL, or make, replay, or resume requests. Do not include real recordings, tokens, or bodies.

```sh
npm test
node src/cli.mjs examples/session.json
node src/cli.mjs examples/broken.json
```

## Fixture format

The top-level object has `revision`, optional `eventIds`, and `records`. Each record is one observed round trip, in delivery order, from one synthetic client to one unchanged endpoint path and at most one session:

```json
{
  "revision": "2025-11-25",
  "records": [
    {
      "method": "POST", "path": "/example", "status": 200,
      "initialize": true, "negotiatedVersion": "2025-11-25",
      "responseHeaders": {"Mcp-Session-Id":"synthetic-session"}
    },
    {
      "method": "GET", "path": "/example", "status": 200,
      "requestHeaders": {
        "Mcp-Protocol-Version":"2025-11-25",
        "Mcp-Session-Id":"synthetic-session"
      },
      "stream":"synthetic-stream", "events":["opaque-z","opaque-a"]
    }
  ]
}
```

- Records require method (`POST`, `GET`, or `DELETE`), a path without host/query/fragment, and HTTP status. `requestHeaders` may contain only `Mcp-Session-Id`, `Mcp-Protocol-Version` and `Last-Event-ID`; `responseHeaders` may contain only `Mcp-Session-Id`. Header keys are case-insensitive and cannot repeat in different casing. No generic headers, bodies, timestamps, or associated files are accepted.
- Ordered `events` are the event IDs **delivered** in that successful response (list of strings, no SSE bodies or framing). Set `stream` to a synthetic logical stream name when providing events. A reconnect can specify its stream to check whether the known anchor originated there; if omitted, the checker checks only that the anchor was delivered before that request. The profile treats event IDs as opaque and checks uniqueness across the selected client transcript, not lexical order. Synthetic numeric fixtures may explicitly set `"eventIds":"numeric"` to additionally check descending decimal IDs per stream (canonical decimal, up to 64 digits). This is a test convention, not an MCP requirement.
- [Historical 2025-11-25 transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#session-management): the first POST may be marked `"initialize":true`. A successful synthetic initialization must record the historical revision the peers selected in `negotiatedVersion` (one of 2025-03-26, 2025-06-18, 2025-11-25). An initialization request's version offer is **not** used as the baseline. When there is no initialization record, the first supported historical request version supplies the baseline (other request versions receive `VERSION_FOR_REVISION` and cannot establish one) and no session ID is assumed assigned. Subsequent requests must carry that version. A successful matching DELETE terminates the assigned session; failed DELETE does not. This bounded profile does not model timeout/404 recovery, reconnect timers, overlapping response deliveries, or a second initialization.
- [2026-07-28 Streamable HTTP binding](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http): protocol sessions and Last-Event-ID resumption were removed. This profile flags legacy initialization, non-POST use, legacy session/resumption headers, and a missing/wrong request version header. It does not apply historical event-ID rules. It cannot compare the HTTP version header against JSON-RPC body metadata because the fixture contains no bodies. The selected revision is explicit, never inferred by checking responses or a remote endpoint.

## Findings and bounds

JSON output contains a synthetic mode (`session`, `stateless`, or null for invalid input) and findings. A finding contains a stable `code`, zero-based `record`, optionally fixed `header` name or zero-based `event` index. It never prints IDs, paths, values, bodies, or underlying exception text.

- Session: `MISSING_SESSION_ID`, `SESSION_ID_MISMATCH`, `UNASSIGNED_SESSION_ID`, `SESSION_ON_INITIALIZE`, `UNEXPECTED_SESSION_ASSIGNMENT`, and `REQUEST_AFTER_TERMINATION`.
- SSE: `DUPLICATE_EVENT_ID`, `DECREASING_EVENT_ID` (explicit synthetic numeric mode only), `UNKNOWN_LAST_EVENT_ID`, `LAST_EVENT_STREAM_MISMATCH`, and `RESUME_REQUIRES_GET`.
- Revision: `MISSING_PROTOCOL_VERSION`, `PROTOCOL_VERSION_CHANGED`, `VERSION_FOR_REVISION`, `LEGACY_INITIALIZE`, `MODERN_METHOD`, `SESSION_NOT_SUPPORTED`, and `RESUMPTION_NOT_SUPPORTED`.

Exit 0 is clean, exit 1 means findings, and exit 2 means invalid arguments/input (`INVALID_FIXTURE`, null record). Input must be a regular UTF-8 JSON file: at most 512 KiB, 2,000 records, 10,000 event IDs, and 256 characters in synthetic IDs.

## Summarize synthetic SSE framing

```sh
node src/cli.mjs --sse-summary examples/keepalive.sse
```

This independent mode counts colon-prefixed comment lines and blank-line-terminated records containing at least one `data` field. An empty `data:` field counts; multiple data lines inside a block count as one record. It supports CRLF, LF and CR. A data block left open at EOF is counted separately with `unterminatedDataRecord: true` and is not dispatched. Other SSE fields do not count as data. No field values, event content, file names or headers are returned.

Per the [SSE parsing rules](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream), keep-alive comments are not application events. See [Go MCP SDK v1.9.0](https://github.com/modelcontextprotocol/go-sdk/releases/tag/v1.9.0) for an example transport that emits idle comments. This mode does not parse MCP payloads, validate notifications, prove delivery or replay anything. Only use synthetic files. The existing 512 KiB input limit and invalid-fixture behavior apply; readable SSE summaries exit 0. The default JSON session check is unchanged.
