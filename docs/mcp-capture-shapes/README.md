# Choose an offline checker for a saved MCP fixture

Use this guide for existing synthetic fixtures. It routes by the **shape of the saved file** and what you are checking, not by a server's hostname or a guess at its protocol revision. Do not point these commands at live services, real captures, credentials, or files with request bodies or headers from production. The examples run from the repository root on pinned Node 26.14.0 and do not modify the fixtures.

[Modern versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) uses a version declaration on each request. A modern client may make a direct request without a prior discovery call. By contrast, [legacy initialization](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) negotiates a version using an `initialize` exchange. Framing and HTTP metadata are different layers; one transport check does not certify the bodies, and one body check does not certify the transport.

## Pick the matching fixture

| What is saved | Use | Do not conclude |
| --- | --- | --- |
| A JSON object with `initializeRequest` and `initializeResponse` | [Legacy handshake checker](../../packages/mcp-handshake-check/README.md) | A pair alone does not validate transport framing. Do not add an empty `followUp` array just to represent missing evidence: providing the array asserts a capture that should include the initialized notification. |
| A `2026-07-28` JSON-RPC request with per-request `_meta`, wrapped in top-level `request`, or an explicit successful `discovery` request/response pair | [Modern discovery/request checker](../../packages/mcp-discovery-check/README.md) | An ordinary direct request does not require a discovery pair. This does not validate HTTP headers, a method's complete input schema, or actual server support. |
| An ordered JSON array of `{stream,line}` records, with one complete wire message per `stdin` or `stdout` line | [Stdio transcript checker](../../packages/mcp-stdio-transcript-check/README.md) | An excerpt can finish with an outstanding ID. A clean result checks the recorded framing and correlation only, not initialization or method contracts. |
| A JSON object with explicit `revision` and HTTP round-trip `records` (allowlisted headers and optional delivered event IDs, no bodies) | [Streamable HTTP summary checker](../../packages/mcp-http-session-check/README.md) | The supplied revision determines which profile applies. Legacy session/replay rules do not apply to modern stateless HTTP. This summary cannot compare a version header against body metadata. |

## Verified synthetic examples

Each command below reports no findings on its matching fixture (exit 0). The HTTP example explicitly reports legacy `session` mode.

```sh
node packages/mcp-handshake-check/cli.mjs packages/mcp-handshake-check/examples/valid.json
node packages/mcp-discovery-check/cli.mjs packages/mcp-discovery-check/examples/direct.json
node packages/mcp-discovery-check/cli.mjs packages/mcp-discovery-check/examples/discovery.json
node packages/mcp-stdio-transcript-check/src/cli.mjs packages/mcp-stdio-transcript-check/examples/clean.json
node packages/mcp-http-session-check/src/cli.mjs packages/mcp-http-session-check/examples/session.json
```

## When evidence is missing or the checker is wrong

- Only one half of a legacy handshake, an HTTP log without its known revision, or a discovery response without the request cannot establish the corresponding exchange. Record what is absent; do not invent a request, ID, or revision. If a fixture is unsupported, stop rather than trying tools until one returns zero.
- A raw text stream, arbitrary HTTP headers, a packet capture, and an SSE body are not supported inputs. Use only the documented synthetic fixture format for the question being investigated. Keep real captures outside this workflow.
- The first mismatch below is syntactically JSON but lacks the legacy pair. The handshake checker exits 1 with `INITIALIZE_REQUEST` and `INITIALIZE_RESPONSE` among the findings; it does **not** mean the modern request is defective. The second uses an HTTP summary where the stdio checker expects a framed transcript array, and exits 2 with `INVALID_FIXTURE`.
- Matching formats can still contain genuine test-fixture defects: the last command exits 1 with `RESPONSE_ID_MISMATCH`, `CAPABILITY_FLAG`, and `CACHE_TTL`. Read codes in the context of that checker's documented scope.

```sh
node packages/mcp-handshake-check/cli.mjs packages/mcp-discovery-check/examples/direct.json
node packages/mcp-stdio-transcript-check/src/cli.mjs packages/mcp-http-session-check/examples/session.json
node packages/mcp-discovery-check/cli.mjs packages/mcp-discovery-check/examples/malformed.json
```

For changes to an implementation rather than choosing a fixture, see the [MCP migration runbook](../../skills/mcp-spec-migration-runbook/SKILL.md).
