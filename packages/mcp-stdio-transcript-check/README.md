# MCP Stdio Transcript Check

Offline structural lint for a **saved, synthetic** stdio transcript. This
program does not start a subprocess, connect to a server, record, repair, or
replay traffic. See the [official MCP stdio transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio).

```sh
npm test
npm run check -- examples/clean.json
```

The fixture is a JSON array of `{stream,line}` entries in recorded order.
Use `stdin` for server-bound requests and responses, `stdout` for
client-bound requests and responses, and optional `stderr` for logs.
The `line` field is one complete wire message as text, excluding the
line separator. Entries on stderr are logs and are not parsed as messages.

This checks MCP-style JSON-RPC object framing, strings or exactly representable
safe integer IDs, and correlations across directions. The checker does not
coerce fractional numeric IDs or correlate IDs rounded by the JSON parser.
Structurally valid Parse error (`-32700`) and Invalid Request (`-32600`)
responses may omit an unreadable ID (MCP) or use `null` (JSON-RPC); these
responses do not consume an outstanding request. All other responses need
a valid ID. See the [MCP messages specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/index#error-responses)
and the [JSON-RPC error response examples](https://www.jsonrpc.org/specification#examples). No batch arrays are modeled.
Notifications may interleave at any position, so the checker does not apply
an invented order restriction. MCP initialization and method-level contracts
are out of scope. A pending request at the end is not itself an error because
a saved transcript may be an excerpt.

| Code | Meaning |
| --- | --- |
| `MULTILINE_FRAME` | A stdin/stdout entry contains a physical newline. |
| `INVALID_JSON` | A stdin/stdout entry cannot be parsed as JSON. |
| `INVALID_MESSAGE` | The entry is not an MCP-style JSON-RPC object. |
| `OUTSTANDING_ID_REUSED` | The same sender reused an ID before receiving a response. |
| `UNMATCHED_RESPONSE` | The opposite stream has no outstanding request with that exact ID. |
| `INVALID_FIXTURE` | Invalid saved fixture or entry. The row is `null` for file/fixture-level errors. |

The report contains codes and zero-based row indexes only, including indexes
over stderr entries. IDs, lines and paths are never printed. Inputs are
bounded at 1 MiB, 2,000 rows and 64 KiB per line. Exit 0 is clean, 1 means
framing or correlation findings, and 2 means invalid fixture. No dependencies.
