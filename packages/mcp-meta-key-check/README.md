# Saved MCP metadata key check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Supply a bounded synthetic key-only list, not a metadata object or values.

```json
{"version":"2026-07-28","keys":["com.example/client_hint","traceparent","io.modelcontextprotocol/protocolVersion","com.example.mcp/sample"]}
```

The [dated Base Protocol metadata naming rules](https://modelcontextprotocol.io/specification/2026-07-28/basic#_meta) define an optional dot-separated label prefix followed by one slash, and a name. Prefix labels begin with an ASCII letter, end with a letter/digit, and allow interior hyphens. A nonempty name starts and ends with alphanumerics, with interior dot, hyphen and underscore allowed. An empty name is allowed by this metadata format. This is not the extension-identifier check.

Exact unprefixed reserved keys (`progressToken`, `traceparent`, `tracestate`, `baggage`) and reserved prefixed names are separately classified. This checker compares the second prefix label case-insensitively to `modelcontextprotocol` or `mcp`; other positions do not make a prefix reserved. A reserved namespace observation is not a claim that a specific key is standardized or that any metadata value is valid. Generic/reserved observations do not fail the check.

Only fixed result codes and zero-based input positions are printed. Limits: 256 KiB UTF-8 JSON, 1024 entries and 256 characters per key. Exit 0 no invalid entries, 1 invalid key/input entries, 2 malformed fixture or unsupported revision. No network or runtime dependencies. Tests: `node --test`.
