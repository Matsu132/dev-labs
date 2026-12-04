# Saved MCP tool listing order check

Run `node index.mjs fixture.json` on Node 26.14.0 or later in 26.x. Compare exactly two saved synthetic `tools/list` snapshots in one local file. The [2026-07-28 tools specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#listing-tools) recommends deterministic ordering when the underlying set has not changed. Order changes are notes, not protocol failure.

```json
{"baseline":{"version":"2026-07-28","scope":"same-fixture-scope","complete":true,"method":"tools/list","result":{"tools":[{"name":"a"},{"name":"b"}]}},"candidate":{"version":"2026-07-28","scope":"same-fixture-scope","complete":true,"method":"tools/list","result":{"tools":[{"name":"b"},{"name":"a"}]}}}
```

Set `complete` true only for a full listing; for pagination, concatenate already saved pages in observed order and omit `nextCursor` in the aggregate result. An explicit next cursor, incomplete listing, differing local scope labels, or other revision is not comparable. The scope is a caller declaration, not verified identity or authorization. No pagination or fetch is performed. Tool names are used only as exact case-sensitive identities; other declaration metadata is not compared.

Status is `stable`, `order_changed`, `set_changed`, `duplicate`, or `not_comparable`. Order notes report zero-based positions that changed after set equality is established. Repeated names within either comparable snapshot invalidate comparison (snapshot index 0 baseline, 1 candidate). Set changes and noncomparable inputs have separate fixed notes. Reports never echo names, scope labels, or content.

Limit: 256 KiB UTF-8 JSON, 1024 tools per listing, 256 characters for a name or scope label. Exit 0 stable/notes, 1 duplicate names, 2 malformed input. No runtime dependencies. Tests: `node --test`.
