# MCP Elicitation Trace Check

An offline TypeScript CLI for checking normalized MCP push-style elicitation traces. It validates accepted form content against the recorded primitive-field schema, distinguishes accept/decline/cancel, correlates URL completion notifications, and reports incomplete or mismatched exchanges.

This is a fixture checker, not an MCP transport, SDK replacement, complete JSON Schema validator, or runtime instrumentation. It does not inspect URLs or print submitted values.

## Quick start / 日本語導入

Requires Node.js 26.14.x.

```sh
cd packages/mcp-elicitation-trace-check
npm install --ignore-scripts --workspaces=false
npm run lint
npm run typecheck
npm test
npm run build
npm run check -- examples/form-and-url.jsonl
```

Exit codes: `0` clean trace, `1` findings, `2` usage or file error.

日本語: MCPの保存済みElicitationトレースをオフラインで検査します。formモードではacceptされた入力が要求スキーマの基本制約に合うか、URLモードでは完了通知とacceptの順序が正しいかを確認します。秘密情報や入力値はレポートに出力しません。

## Normalized JSONL format

Each line is one event:
- `request`: `id`, `mode` (`form` or `url`), and `requestedSchema` for form or `elicitationId` for URL.
- `completion`: `elicitationId` from `notifications/elicitation/complete`.
- `response`: matching `id` and `action` (`accept`, `decline`, `cancel`); accepted form responses include `content`.

IDs preserve JSON type: number `0` and string `"0"` are different. The checker reports line numbers and stable codes only.

## Supported form constraints

The checker supports a deliberately small, documented subset: object schemas with primitive string, number, integer and boolean properties; `required`; `enum`; `minimum`; `maximum`; `minLength`; and `maxLength`. Unsupported field schemas are reported rather than silently treated as validated. It does not implement regex, format, nested objects, arrays, defaults, or all JSON Schema keywords.

## Findings

`INVALID_JSON`, `INVALID_EVENT`, `INVALID_REQUEST`, `INVALID_REQUESTED_SCHEMA`, `UNSUPPORTED_FIELD_SCHEMA`, `UNSUPPORTED_SCHEMA_CONSTRAINT`, `DUPLICATE_IN_FLIGHT_ID`, `ORPHAN_RESPONSE`, `UNANSWERED_REQUEST`, `INVALID_ACTION`, `ACCEPT_CONTENT_NOT_OBJECT`, `REQUIRED_FIELD_MISSING`, `FIELD_TYPE_MISMATCH`, `FIELD_NOT_REQUESTED`, `FIELD_BELOW_MINIMUM`, `FIELD_ABOVE_MAXIMUM`, `FIELD_TOO_SHORT`, `FIELD_TOO_LONG`, `FIELD_NOT_IN_ENUM`, `CONTENT_ON_NON_ACCEPT`, `MISSING_ELICITATION_ID`, `DUPLICATE_ELICITATION_ID`, `ORPHAN_COMPLETION`, `DUPLICATE_COMPLETION`, `COMPLETION_AFTER_RESPONSE`, `URL_ACCEPTED_BEFORE_COMPLETION`.

## References and differentiation

- [MCP TypeScript SDK Elicitation guide](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/servers/elicitation.md)
- [SDK issue #1844: primitive schema validation and extra JSON Schema keys](https://github.com/modelcontextprotocol/typescript-sdk/issues/1844)
- [SDK issue #2542: accepted elicitation content and validation in an example](https://github.com/modelcontextprotocol/typescript-sdk/issues/2542)

Unlike generic JSON-RPC correlation, this checks elicitation-specific form content and URL completion semantics. Unlike runtime SDK validation, it can be applied to saved, redacted fixtures in CI.

No runtime dependencies, network calls, subprocesses or credentials. Development dependencies are TypeScript, ESLint, typescript-eslint and Node.js type definitions; audit and lockfile checks run in CI. Review transitive licenses and advisories before release.

## Limitations

This checker targets normalized push-style `elicitation/create` traces. It does not validate 2026-07-28 `input_required` multi-round trips, transport/session behavior, complete JSON Schema semantics, or whether a URL was actually visited. It does not prove the source trace is complete or authentic.
