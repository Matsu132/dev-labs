# MCP Registry listing parity check

Compare what a release intended with a saved official [Registry v0.1 response](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/api/official-registry-api.md) without querying a registry.

```sh
node packages/mcp-registry-listing-parity-check/cli.mjs packages/mcp-registry-listing-parity-check/examples/server.json packages/mcp-registry-listing-parity-check/examples/listing.json
```

Use one local intended `server.json` and either a saved detail envelope `{ "server": ..., "_meta": ... }` or one saved list/history page `{ "servers": [...], "metadata": ... }` as described in the [OpenAPI schema](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/api/openapi.yaml). Only an exact literal name **and** version identify a row. A match can be active, non-active (deprecated or deleted), or unconfirmed (for example, missing/unknown official status or ambiguous evidence). `isLatest` is never consulted. If absent on a page with a continuation cursor, it is unconfirmed; absence without a cursor means **only** absent from the supplied snapshot, not absent from the Registry at any time. Use appropriately scoped snapshots; the checker does not infer the original query or what other pages contain.

The comparison is limited to description; package types, identifiers and versions; remote endpoint locations; transport types and package transport endpoints; and required environment and header **names** on matching distribution entries (headers case-insensitive). Other fields, input values, defaults, descriptions of inputs, authorization settings, arguments, URI query strings and fragments are excluded. Package-local endpoint metadata permits literal HTTP or HTTPS; remote endpoints remain HTTPS-only. URL templates or URL user information make the projection unsupported, not a successful check. JSON object order and package/remote/header list order are not significant; reported findings contain codes only, never URLs, names, cursor strings, defaults or values.

Inputs must be regular local UTF-8 JSON files up to 256 KiB each, with a 64-level JSON depth and 256 entries per compared list. Duplicate JSON object keys and symlink input files are rejected. Exit **0**: selected active snapshot matched in scope; **1**: drift, non-active, absent or inconclusive; **2**: malformed or unsupported input. The checker is not a full schema validator or proof of current publication, reachability or ownership.
