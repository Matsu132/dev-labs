# Offline MCP paginated cache scope check

Check saved **synthetic cache hint metadata** for pages explicitly taken from one collection in MCP revision `2026-07-28`. The checker is read-only, does not run or model any cache, and never reads collection content, identities, request header values, page cursors, or URIs.

    node packages/mcp-page-cache-scope-check/cli.mjs packages/mcp-page-cache-scope-check/examples/consistent.json
    node packages/mcp-page-cache-scope-check/cli.mjs packages/mcp-page-cache-scope-check/examples/scope-changed.json

Provide one regular UTF-8 JSON file (at most 256 KiB). Set `protocolVersion` to `2026-07-28`, `method` to one of `tools/list`, `prompts/list`, `resources/list` or `resources/templates/list`, and `sameCollection` to `true` only when the synthetic pages are known to describe the same collection. Provide 1–100 `pages`, each with just `cacheScope` (`public` or `private`) and finite nonnegative `ttlMs`. Do not use this shape for a live transcript. Unknown fields or invalid shapes are rejected.

The [versioned MCP schema](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/schema/2026-07-28/schema.ts) requires both hints on these four methods. See also [Pagination](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/pagination) and the [MCP Python SDK caching guide](https://py.sdk.modelcontextprotocol.io/client/caching/). The cross-page scope comparison is a local collection consistency check; it does **not** claim MCP requires equal scopes or TTLs on every page. It does not prescribe shared-cache behavior.

- `CACHE_SCOPE_CHANGED`: a valid scope differs from the first valid one in the same collection. Both directions are errors for this check. In the changed example, each page can pass by itself, but together they disagree.
- `CACHE_TTL_CHANGED`: a valid TTL differs from the first valid TTL. This is an advisory warning, separate from scope. A zero TTL is valid.
- `CACHE_SCOPE_MISSING` and `CACHE_TTL_MISSING` identify missing hints; `*_INVALID` identifies malformed hints. Missing or invalid hints never supply a default and are excluded from comparison.

Reports contain fixed codes, severity and ordinal logical paths only. Exit 0 means no errors (TTL warnings may be present), 1 means findings of error severity, and 2 means invalid CLI usage or unreadable, oversized, malformed JSON.
