# MCP Resource Route Check

Offline CI developer tool detecting overlapping resource templates and ambiguous or unmatched sample URIs. The MCP TypeScript SDK checks registered templates in sequence; overlapping routes can make selection order-dependent. Unlike Inspector's URI expansion, this checks pairs of routes without executing a server.

Deliberately restricted subset: lowercase scheme and literal lowercase host, optional slash-separated nonempty ASCII unreserved segments, whole-segment simple variables with unique names. No query, fragment, percent encoding, ports, optional or exploded expressions, or URI normalization. Unsupported input fails closed. This is not an RFC 6570 validator or a security boundary. Static resources and SDK-specific matching are not modeled. Reports use zero-based indexes, not URI values.

## Quick start / 日本語導入
Node.js 26 LTSを推奨します（最小対応バージョンは22）。テンプレートとサンプルURIをJSONに記録し、以下を実行します。
```sh
cd packages/mcp-resource-route-check
npm install --ignore-scripts --workspaces=false
npm run build
npm run check -- examples/routes.json
```
Exit codes: 0 clean, 1 overlap or sample mismatch, 2 invalid/unsupported fixture. Limits: 200 templates, 1000 samples, 2048 characters per URI. No runtime dependencies.

References:
- https://github.com/modelcontextprotocol/typescript-sdk/blob/main/packages/server/src/server/mcp.ts
- https://github.com/modelcontextprotocol/typescript-sdk/issues/677
- https://github.com/modelcontextprotocol/inspector/blob/main/core/mcp/uriTemplate.ts

Development dependencies use permissive MIT/Apache-2.0 licenses. No npm publication.

## Compiler and lint versions

`npm run build` and `npm run typecheck` use TypeScript 7 through the `typescript-build` npm alias. The regular `typescript` dependency stays on the 6.0 line only for the `typescript-eslint` parser, which does not support 7 yet. The split avoids overriding the parser's peer requirements. Use the npm scripts rather than invoking an unqualified `tsc`.
