# MCP Tool Pin

A zero-runtime-dependency TypeScript helper for pinning approved MCP tool declarations to a locally assigned server identity. Unlike catalog linting or pagination validation, this checks an individual declaration against an independently approved snapshot before a caller chooses to invoke it.

With Node.js 26 LTS, run `npm ci && npm test --workspace=mcp-tool-pin` from the repository root, then run `node packages/mcp-tool-pin/examples/check.mjs`. The workspace builds with TypeScript 7. ESLint uses the root TypeScript 6 dependency required by `typescript-eslint`. Use pinTool(serverId, tool) only after independent review; persist the returned pin in trusted configuration. Use matchesPin before invocation. Any changed field requires review. Inputs must be parsed JSON values; arrays retain order. Non-finite numbers are rejected with a TypeError, including numbers outside the runtime range after parsing. The server identity must be assigned by the trusted caller, not supplied by the remote peer. This is not authentication, authorization, or proof of actual behavior; a server can change behavior without changing its declaration. Do not automatically approve new pins. No network calls.

## Verify from CI

After building the workspace, pass the trusted server ID and two local JSON files explicitly:

```sh
node packages/mcp-tool-pin/dist/cli.js --server internal-server approved-pin.json candidate-tool.json
```

The approved pin must come from trusted storage and contain nonblank `server` and `name` strings and a 64-character lowercase SHA-256 hex `digest`. Pass the server ID from independently trusted configuration, not from either input file. The candidate is one tool declaration, not a whole catalog. Each input must be a local regular UTF-8 JSON file of at most 1 MiB (1,048,576 bytes) and at most 64 nested objects or arrays, counting the outermost container. Limits apply before declaration canonicalization.

| Exit | JSON status | Stream |
| --- | --- | --- |
| 0 | `match` | stdout |
| 1 | `changed` (including a different server ID) | stdout |
| 2 | `invalid_input` | stderr |

The report includes no paths, identities, digests, or declaration data. The command reads both files only and cannot create, approve, or change a pin. It does not contact or invoke the server.

### Explain a single declaration change

```sh
node packages/mcp-tool-pin/dist/cli.js explain --server internal-server approved-pin.json approved-tool.json candidate-tool.json
```

Pass the existing approved declaration and pin from trusted storage; the baseline must reproduce that pin and use the caller-supplied server ID. All three regular UTF-8 JSON files are subject to the same byte and nesting limits.

A match is still `{"status":"match"}` on stdout (exit 0). A valid change adds only the fixed `categories` array to `{"status":"changed"}` on stdout (exit 1). A different server ID, a baseline that does not reproduce the stored pin, or malformed input returns only `{"status":"invalid_input"}` on stderr (exit 2). No paths, IDs, declarations, hashes or schema keys are printed. The command does not write or approve pins.

### Check a complete catalog

```sh
node packages/mcp-tool-pin/dist/cli.js verify-catalog --server internal-server approved-pins.json candidate-catalog.json
```

Provide a JSON array of existing approved pins, all for the exact caller-supplied server ID, and a normalized JSON object with a `tools` array. The file byte and nesting limits above also apply to catalog checks; each pin or tool list accepts up to 1,000 entries. An empty set matches an empty catalog.

The exit codes and streams are the same as the single check. On valid input, the report contains `status` and five counts: `missing` and `unapproved` count distinct absent names; `duplicatePins` and `duplicateTools` count rows beyond the first occurrence on each side; `changed` counts different declarations whose names are unique on both sides. Duplicate names fail rather than choosing a declaration to compare. Wrong-server pins and malformed inputs return `invalid_input` without counts or payloads. This command neither writes approvals nor connects to an MCP server.

## Update an existing pin

1. Keep the previously approved declaration alongside its pin in trusted storage. A pin stores the server ID, tool name, and digest, not the declaration needed to review a diff.
2. When `matchesPin` returns false, keep the existing approval in place and do not use the changed declaration. Confirm that the caller-supplied server ID is the intended one, then compare the candidate and previously approved JSON. Invalid tool identity throws instead of returning false; treat that as a rejected check as well.
3. If independent review accepts the change, call `pinTool` with the same trusted ID and the approved declaration, and replace the stored declaration and pin together. Confirm the approved pair now matches.

For shared logs, use `explainPinChange(pin, approvedDeclaration, candidateDeclaration)` after checking the caller's server identity. It first verifies the approved declaration against the trusted pin. Its status is `match`, `baseline_mismatch`, `invalid_candidate`, or `changed`. Only `changed` includes categories, in fixed order: `tool_identity`, `description`, `input_schema`, `output_schema`, `annotations`, `other`. The report never contains declaration values, field names from the declaration, server IDs, or digests. It is review guidance only and does not approve a change.

Reordered object keys do not affect the digest. Array order is significant, so an array reorder can require review even if it seems harmless. A matching pin only confirms declaration identity, not actual behavior or server authentication.

References: https://github.com/modelcontextprotocol/typescript-sdk/issues/2777 and https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/servers/tools.md

## 日本語
承認済みのMCPツール定義をSHA-256で固定し、説明・スキーマ・アノテーション等の変更を検知する補助ライブラリです。Node.js 26 LTSを使い、リポジトリ直下で `npm ci && npm test --workspace=mcp-tool-pin` を実行すると導入を確認できます。承認済みハッシュは信頼できる設定に保存してください。実際のツール動作や認可の安全性を保証するものではありません。
