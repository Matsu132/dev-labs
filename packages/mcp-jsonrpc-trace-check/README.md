# MCP JSON-RPC Trace Check

Offline validator for captured MCP JSON-RPC message traces. It correlates requests and responses in both directions, detects duplicate in-flight IDs, orphan/duplicate responses, unanswered requests, malformed envelopes, and suspicious cancellation references.

No MCP connection, telemetry, runtime dependencies, or network access. Trace order is significant and must reflect the observed wire order. One JSON object per JSONL line:

```json
{"direction":"client->server","message":{"jsonrpc":"2.0","id":0,"method":"tools/call"}}
{"direction":"server->client","message":{"jsonrpc":"2.0","id":0,"result":{}}}
```

## Quick start / 日本語導入

Node.js 26.14.0 以上を使用します。

```sh
npm install --ignore-scripts
npm run lint
npm run typecheck
npm test
npm run check -- examples/trace.jsonl
```

Exit codes: 0 no errors (warnings are allowed), 1 protocol errors, 2 invalid input or usage.

## Checks

- Correlates request IDs per sender direction; numeric `0` and string IDs are handled distinctly.
- Allows sequential ID reuse after the earlier request completes.
- Flags duplicate in-flight IDs, orphan/duplicate responses and unanswered requests.
- Checks cancellation references against outstanding requests and flags initialize cancellation.
- Validates basic JSON-RPC 2.0 envelope shape.

This is a trace linter, not a transport implementation or full JSON-RPC/MCP conformance suite. It cannot infer dropped messages outside the captured trace, concurrency timing not represented by trace order, or every method-specific rule. Redact secrets before sharing trace files; the checker does not print message payloads in findings.

## References

- [MCP 2026-07-28 basic protocol](https://modelcontextprotocol.io/specification/2026-07-28/basic)
- [MCP cancellation](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/cancellation)
- [TypeScript SDK issue #2433](https://github.com/modelcontextprotocol/typescript-sdk/issues/2433)
- [TypeScript SDK issue #2283](https://github.com/modelcontextprotocol/typescript-sdk/issues/2283)
- [Official TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)

Development dependencies are MIT or Apache-2.0 licensed. No npm publication is performed.
