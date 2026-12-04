# Saved MCP cache hint check

Run `node index.mjs fixture.json` on Node 26.14.0 or a later Node 26 release. Supply one synthetic local JSON file, never authenticated responses or live traffic.

```json
{"responses":[{"version":"2026-07-28","method":"tools/list","response":{"result":{"resultType":"complete","tools":[],"ttlMs":0,"cacheScope":"private"}}}]}
```

The [dated MCP schema](https://modelcontextprotocol.io/specification/2026-07-28/schema) and [changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) put both fields inside the success `result`, not in `_meta`. The documented TTL type is a number: zero is immediately stale and a positive number is a duration; negative, nonfinite and non-number values fail. Both scopes, `public` and `private`, are accepted. The final specification requires both fields, but **this migration check reports missing fields as notes** and accepts note-only input; this is not strict compliance certification.

Covered methods: `tools/list`, `prompts/list`, `resources/list`, `resources/templates/list`, `resources/read`. Discovery and other methods are excluded. Four published older revisions through 2025-11-25 are skipped; a different revision on a covered method is reported as unsupported. Protocol errors and interim responses are not inspected for cache hints. This tool does not validate entire method payloads, infer whether a result may be shared, emulate a cache, fetch content, or modify fixtures.

Limits: 256 KiB UTF-8 JSON and 512 rows. Reports only fixed codes, levels and zero-based row indexes. Exit 0 for no errors (including notes), 1 for invalid hints or envelopes, 2 for malformed fixture container or file failure. Local tests: `node --test`.
