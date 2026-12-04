# Saved MCP list capability observations

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Use synthetic, already normalized observation summaries only; this tool issues no calls.

```json
{"version":"2026-07-28","cases":[{"coverageComplete":true,"scope":["tools/list"],"capabilities":{"tools":{}},"observations":{"tools/list":{"outcome":"listed","itemCount":0}}}]}
```

The dated specifications for [tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#capabilities), [prompts](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts#capabilities), and [resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources#capabilities) define capability declarations and require corresponding list methods. An empty successful list is still a success. This compares one explicit scope per fixture case, not different peers or inferred environments. A declaration is an object at the named capability key, including an empty object. Only methods in the case's `scope` are checked. Set `coverageComplete` when the scope is deliberately assigned and the saved accounting can be interpreted; with false, the case is noted as incomplete rather than checked for contradictions.

Use `listed` plus an item count, `unsupported` for an explicitly established method-not-supported outcome, or `other_error` when the observed error does not establish support; omit a method's observation for unobserved (never interpreted as unsupported). Method indexes are fixed: 0 tools/list, 1 prompts/list, 2 resources/list. Output does not contain actual counts, catalog data, capability setting values, or identities. No live requests, JSON-RPC body parsing, URI resolution or pagination. Limits: 256 KiB UTF-8 JSON, 256 cases. Exit 0 no contradictions including notes, 1 declaration/observation contradictions, 2 invalid file or revision. Tests: `node --test`.
