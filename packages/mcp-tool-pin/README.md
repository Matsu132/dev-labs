# MCP Tool Pin

A zero-runtime-dependency TypeScript helper for pinning approved MCP tool declarations to a locally assigned server identity. Unlike catalog linting or pagination validation, this checks an individual declaration against an independently approved snapshot before a caller chooses to invoke it.

With Node.js 26 or newer, run `npm ci && npm test --workspace=mcp-tool-pin` from the repository root, then run `node packages/mcp-tool-pin/examples/check.mjs`. The workspace builds with TypeScript 7. ESLint uses the root TypeScript 6 dependency required by `typescript-eslint`. Use pinTool(serverId, tool) only after independent review; persist the returned pin in trusted configuration. Use matchesPin before invocation. Any changed field requires review. Inputs must be parsed JSON values; arrays retain order. Non-finite numbers are rejected with a TypeError, including numbers outside the runtime range after parsing. The server identity must be assigned by the trusted caller, not supplied by the remote peer. This is not authentication, authorization, or proof of actual behavior; a server can change behavior without changing its declaration. Do not automatically approve new pins. No network calls.

## Update an existing pin

1. Keep the previously approved declaration alongside its pin in trusted storage. A pin stores the server ID, tool name, and digest, not the declaration needed to review a diff.
2. When `matchesPin` returns false, keep the existing approval in place and do not use the changed declaration. Confirm that the caller-supplied server ID is the intended one, then compare the candidate and previously approved JSON. Invalid tool identity throws instead of returning false; treat that as a rejected check as well.
3. If independent review accepts the change, call `pinTool` with the same trusted ID and the approved declaration, and replace the stored declaration and pin together. Confirm the approved pair now matches.

For shared logs, use `explainPinChange(pin, approvedDeclaration, candidateDeclaration)` after checking the caller's server identity. It first verifies the approved declaration against the trusted pin. Its status is `match`, `baseline_mismatch`, `invalid_candidate`, or `changed`. Only `changed` includes categories, in fixed order: `tool_identity`, `description`, `input_schema`, `output_schema`, `annotations`, `other`. The report never contains declaration values, field names from the declaration, server IDs, or digests. It is review guidance only and does not approve a change.

Reordered object keys do not affect the digest. Array order is significant, so an array reorder can require review even if it seems harmless. A matching pin only confirms declaration identity, not actual behavior or server authentication.

References: https://github.com/modelcontextprotocol/typescript-sdk/issues/2777 and https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/servers/tools.md

## 日本語
承認済みのMCPツール定義をSHA-256で固定し、説明・スキーマ・アノテーション等の変更を検知する補助ライブラリです。Node.js 26以降を使い、リポジトリ直下で `npm ci && npm test --workspace=mcp-tool-pin` を実行すると導入を確認できます。承認済みハッシュは信頼できる設定に保存してください。実際のツール動作や認可の安全性を保証するものではありません。
