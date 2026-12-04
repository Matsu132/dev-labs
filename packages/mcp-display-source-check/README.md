# Saved MCP display-name source check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Supply saved synthetic declarations and expected field labels. No display string is rendered or reported.

```json
{"version":"2026-07-28","cases":[{"kind":"tool","expectedSource":"annotations.title","declaration":{"name":"synthetic","annotations":{"title":"Example"}}},{"kind":"prompt","expectedSource":"name","declaration":{"name":"sample"}}]}
```

The [dated MCP schema](https://modelcontextprotocol.io/specification/2026-07-28/schema#tool) gives display precedence to an explicit `title`. If absent, a tool uses `annotations.title` before `name`; prompt or resource uses `name`. Non-tool annotations are not title sources. This is a presence-based fixture profile, not a UX assessment: an explicitly provided empty title is a string and is treated as present. A malformed tool title field is an invalid declaration, not silently omitted. Unknown fields are not examined.

Reports use fixed codes, zero-based case positions, and the fixed source enum only. The 256 KiB UTF-8 input/512 case limit applies. Exit 0 all expectations match, 1 mismatch or invalid declaration, 2 invalid fixture or unsupported revision. No live service, host, model or network. Tests: `node --test`.
