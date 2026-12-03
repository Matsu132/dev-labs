# MCP Subscription Contract Check

Offline CLI/library for comparing recorded server capabilities, requested subscription filters and acknowledged filters for MCP 2026-07-28. Detects grants outside the requested or advertised subset, warns on dropped requests and unknown extension filters. Does not connect to servers, prove delivery, validate complete protocol envelopes or support legacy subscription methods. Supply normalized JSON objects, not raw RPC messages. Reports omit resource URI values.

## Quick start / 日本語導入
Node.js 22以上で、宣言・要求・応答のフィルターをサンプルと同じ形式で保存し検証します。
```sh
cd packages/mcp-subscription-contract-check
npm install --ignore-scripts --workspaces=false
npm run build
npm run check -- examples/subscription.json
```
Exit codes: 0 no errors (warnings may exist), 1 unsupported grant, 2 invalid fixture.

If your CI requires every requested core notification filter or resource subscription to be acknowledged, opt in:

```sh
npm run check -- --require-all-requested examples/subscription.json
```

In this mode, a `REQUEST_NOT_GRANTED` finding also exits 1. Warnings about unknown extensions alone still exit 0, and the JSON findings and their severities stay unchanged.

No runtime dependencies or network access. Development dependencies use MIT or Apache-2.0 licenses; transitive dependencies require separate review.

References:
- https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/clients/subscriptions.md
- https://github.com/modelcontextprotocol/typescript-sdk/issues/2868
- https://github.com/modelcontextprotocol/typescript-sdk/issues/2569
