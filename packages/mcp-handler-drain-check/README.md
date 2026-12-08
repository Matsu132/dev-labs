# MCP Handler Drain Check

An offline TypeScript trace checker for server-handler shutdown races. It flags a close operation that resolves while requests are still waiting on asynchronous request factories or extension setup.

This is a synthetic event-trace diagnostic, not an MCP conformance suite and not a live SDK probe.

## Why

The MCP TypeScript SDK issue [#3276](https://github.com/modelcontextprotocol/typescript-sdk/issues/3276) reports that `handler.close()` can miss in-flight modern requests still awaiting `factory()` or `extensionsSettled`. This tool lets maintainers encode the expected drain ordering in a small JSONL fixture and catch regressions in their own adapters.

## Install and run

Requires Node.js 26.14.x (same pinned runtime as this repository).

```sh
npm install --ignore-scripts --workspaces=false
npm run lint
npm run typecheck
npm test
npm run check -- examples/close-race.jsonl
```

Exit codes: `0` no diagnostics, `1` trace findings, `2` file/usage error.

## Trace format

One JSON object per line:

- `request-start`: a modern request enters the handler; requires `requestId`.
- `factory-start`, `factory-settled`: async request factory lifecycle.
- `extensions-settled`: extension setup for that request has completed.
- `response-sent` or `request-failed`: request leaves the in-flight set.
- `close-start`, `close-resolved`: handler close lifecycle.

The checker reports when close resolves while any request is still active, as well as malformed or inconsistent event sequences. Request IDs are never printed in diagnostics.

## Scope and security

- Reads only the supplied local fixture.
- No network access, subprocesses, runtime dependencies, telemetry, or credentials.
- Static trace interpretation only; it does not instrument an SDK or prove behavior not present in the trace.
- MIT licensed.

## 日本語

MCPサーバーハンドラーの終了処理について、非同期factoryや拡張初期化を待たずにcloseが完了してしまう競合を、保存済みJSONLイベント列から検出するオフライン検査ツールです。実サーバーへの接続やSDKの計測は行いません。上記の形式で合成ログを作成し、CIで `npm run check -- path/to/trace.jsonl` を実行してください。
