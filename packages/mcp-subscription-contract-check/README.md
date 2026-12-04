# MCP Subscription Contract Check

Offline CLI/library for comparing recorded server capabilities, requested subscription filters and acknowledged filters for MCP 2026-07-28. Detects grants outside the requested or advertised subset, warns on dropped requests and unknown extension filters. Does not connect to servers, prove delivery, validate complete protocol envelopes or support legacy subscription methods. Supply normalized JSON objects, not raw RPC messages. Reports omit resource URI values.

## Quick start / 日本語導入
Node.js 26 LTSで、宣言・要求・応答のフィルターをサンプルと同じ形式で保存し検証します。
```sh
cd packages/mcp-subscription-contract-check
npm install --ignore-scripts --workspaces=false
npm run build
npm run check -- examples/subscription.json
```
Exit codes: 0 no errors (warnings may exist), 1 unsupported grant, 2 invalid fixture or CLI arguments.

For the default, strict, and basic trace modes, file-read and JSON syntax errors
produce distinct messages on stderr without including the path or fixture source.
Usage is printed for the wrong number of arguments. Interleaved and lifecycle
trace modes retain their structured `INVALID_TRACE` JSON output for invalid input.

If your CI requires every requested core notification filter or resource subscription to be acknowledged, opt in:

```sh
npm run check -- --require-all-requested examples/subscription.json
```

In this mode, a `REQUEST_NOT_GRANTED` finding also exits 1. Warnings about unknown extensions alone still exit 0, and the JSON findings and their severities stay unchanged.

No runtime dependencies or network access. Development dependencies use MIT or Apache-2.0 licenses; transitive dependencies require separate review.

## Compare honored filters with a saved baseline

Build with `npm run build`, then run:

```sh
node dist/src/grant-baseline-cli.js baseline.json candidate.json
```

Both local files must contain **only** their normalized honored object, such
as `{"toolsListChanged":true,"resourceSubscriptions":["example://synthetic.invalid/a"]}`,
not an RPC message or a full grant-check fixture. Supported fields are the three
core Boolean list-change flags and `resourceSubscriptions`. Omitted/false flags
are equivalent. Resource entries are compared as exact strings; order and
repeated identical entries do not matter. Unknown extension fields are rejected.

Removals exit 1. Additions are reported separately and do not fail the check.
Unchanged or additive grants exit 0; malformed input exits 2. The JSON report
uses stable codes and distinct-entry counts, not URI values or paths. Each file
is limited to 128 KiB, and a resource list has at most 256 strings of up to
2,048 characters each. The comparison does not check delivery, parse raw
recordings, normalize URIs, or connect to a server.

## Check a saved subscription trace

Use `npm run check -- --trace examples/trace.json` to check acknowledgement order and correlation for a single isolated subscription. The local JSON object contains an expected `requestId` and an ordered `rows` array. Each row is `{"kind":"acknowledgment","subscriptionId":0}` or `{"kind":"event","subscriptionId":0}`. IDs are strings or JavaScript safe integers, including numeric zero; the string `"0"` does not match the number `0`. The first row must be the only acknowledgement.

The output contains only finding codes and zero-based row indexes (`null` for findings about the whole trace). Exit 0 for a clean trace, 1 for ordering or correlation problems, and 2 for invalid input or malformed frames. Rows may include other JSON fields, but the checker neither interprets them nor prints their names or values. This mode does not parse raw captures, connect to any server, replay traces, or validate event payloads.

### Check which events were delivered

Use `npm run check -- --trace-events examples/trace-events.json` to also check whether delivered events were both requested and acknowledged. Supply top-level `requested` and `honored` filter objects with optional Boolean `toolsListChanged`, `promptsListChanged`, and `resourcesListChanged` keys, and an optional `resourceSubscriptions` array of nonempty URI strings. Missing keys grant nothing. Set each event row's `eventType` to one of those three catalog-change types, or to `resourceUpdated` with a `uri` string that must match exactly in both filters.

Not-requested and not-honored events are mismatches (exit 1); malformed filters/rows or unsupported event types exit 2. The existing order and correlation checks still apply, and reports contain only codes and row indexes. Plain `--trace` does not require or interpret any event filters or types.

### Check already saved JSON-RPC notification objects

Run `npm run check -- --trace-rpc examples/trace-rpc.json` for a local JSON object with one `request` (the original JSON-RPC 2.0 `subscriptions/listen` request) and a `notifications` array in observed order. Use only the already isolated subscription's acknowledgement and core notifications. The adapter reads the request's `id` and `params.notifications`, the acknowledgement's honored filter, and `params._meta["io.modelcontextprotocol/subscriptionId"]` on each notification. For resource updates it checks the exact `params.uri` against both filters. Numeric ID 0 is valid and does not match string "0".

Reports retain only codes and zero-based notification indexes. Structural or unsupported input exits 2; a well-formed mismatch exits 1. Do not include protocol responses, other subscriptions, or transport logs: this does not import capture formats, correlate separate streams, connect, or replay events. Existing normalized trace modes are unchanged.

Reference: [MCP subscription pattern](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/basic/patterns/subscriptions.mdx).

References:
- https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/clients/subscriptions.md
- https://github.com/modelcontextprotocol/typescript-sdk/issues/2868
- https://github.com/modelcontextprotocol/typescript-sdk/issues/2569

### Check interleaved normalized subscriptions

Use `npm run check -- --trace-interleaved examples/trace-interleaved.json`
to check order within each declared subscription, not across the channel.
Declare 1–32 distinct `requestIds` (safe integers or strings up to 128
characters). Supply up to 2,048 ordered `rows` using the normalized `kind` and
`subscriptionId` fields above; the JSON file is limited to 256 KiB. Numeric
`0` and string `"0"` are separate IDs. Each declared subscription must have
one acknowledgment before any of its events. Rows for other known IDs do not
affect that order.

Reports contain only codes and zero-based row indexes. `MISSING_ACKNOWLEDGMENT`
uses a single `null` row when one or more declared IDs lack acknowledgment.
`EVENT_BEFORE_ACKNOWLEDGMENT`, `UNKNOWN_SUBSCRIPTION_ID` and
`DUPLICATE_ACKNOWLEDGMENT` are trace findings. Exit 0 for a clean trace, 1 for
trace findings, and 2 for invalid input or malformed rows. This separate mode
does not interpret filters or payloads, parse raw RPC, connect or replay traces.

### Check lifecycle markers in a saved trace

Use `npm run check -- --trace-lifecycle examples/trace-lifecycle.json` for an
isolated, normalized subscription trace. Keep the single `requestId` and the
existing acknowledgment and event rows. Add one final observation:

- `{"kind":"completion","subscriptionId":0}`: the server's successful
  completion was observed, and the ID matches the request exactly.
- `{"kind":"transport-interrupted"}`: the transport was known to close
  without a successful completion.
- `{"kind":"capture-ended"}`: recording stopped before the ending was known.
  This does not establish that the transport closed.

These are normalized observations rather than wire message shapes. Use one
marker, not a second marker for routine teardown after successful completion.
Without any marker the checker reports `MISSING_TERMINAL_MARKER` (unknown);
it does not infer an interruption. Duplicate markers and rows after any
terminal observation are findings. Only a clean, acknowledged completion
exits 0; an interrupted, truncated, incomplete, or inconsistent trace exits 1.
Malformed input exits 2. The checker reads at most a 256 KiB JSON file with
2,048 rows, and string IDs are limited to 128 characters. The report contains
only codes and zero-based row indexes (or `null` for whole-trace findings).
Other modes keep their current behavior. No live capture, connections, raw
RPC parsing in this mode, replay, or reconnect actions.

See [MCP subscription closure semantics](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/basic/patterns/subscriptions.mdx#graceful-closure).
