# Saved MCP resource-read existence expectations

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Provide synthetic expected outcomes and minimal observations only, not full responses or endpoints.

```json
{"cases":[{"version":"2026-07-28","expected":"present","outcome":{"verdict":"success","contentsCount":0}},{"version":"2026-07-28","expected":"absent","outcome":{"verdict":"error","code":-32602}},{"version":"2025-11-25","expected":"absent","outcome":{"verdict":"error","code":-32002}}]}
```

This server-expectation profile uses the official [2025-11-25 resource error recommendation](https://modelcontextprotocol.io/specification/2025-11-25/server/resources#error-handling) for `-32002` and the [2026-07-28 resource error requirement](https://modelcontextprotocol.io/specification/2026-07-28/server/resources#error-handling) for `-32602`. A newer client may accept the older code for compatibility, but using the other revision's code is a mismatch against the declared server fixture. A `-32602` alone is not proof of absence; existence is supplied only by `expected`. A successful read of a present resource can contain zero entries. Successful empty and nonempty results for an absent resource are separately flagged. Protocol errors for a present expected success are mismatches, not evidence that it is absent.

Only terminal outcomes in those two revisions are supported. The checker does not validate resource content or fetch, resolve, or print URIs. Use size-limited local synthetic fixtures: one regular UTF-8 JSON file up to 256 KiB and 512 cases. Reports only fixed codes and zero-based case indexes. Exit 0 no findings, 1 expectation mismatch, 2 malformed/unsupported fixture. Tests: `node --test`.
