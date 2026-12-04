# Saved MCP TypeScript SDK result view check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Use synthetic result pairs only. This compares a saved complete wire result to an explicitly labeled TypeScript SDK v2 application view; it does not run the SDK or interpret content.

```json
{"version":"2026-07-28","pairs":[{"method":"tools/call","raw":{"view":"raw","result":{"resultType":"complete","content":[]}},"client":{"view":"client","result":{"content":[]}}}]}
```

The [official TypeScript SDK v2 migration guide](https://ts.sdk.modelcontextprotocol.io/v2/migration/support-2026-07-28#wire-only-members-hidden-from-public-types) explains that the protocol layer consumes and strips a complete result's top-level `resultType` before typed results reach application code. This local check projects just that one known difference. It compares other fields without rewriting `_meta`, nested discriminators or arrays. Missing, changed and extra fields each get a fixed code for the pair; output never includes key names or values. Order of object keys is not significant; array order is. A missing view label is a finding, not an inferred guess.

Only successful complete `tools/call`, `prompts/get`, and `resources/read` pairs on the dated revision are in this fixture profile. Other SDK behavior, interim results, schema validation, request metadata, discovery and protocol errors are outside this comparison. Limits: one regular UTF-8 file, 256 KiB, 256 pairs, JSON depth 32 and 10,000 nodes. Exit 0 no findings, 1 findings, 2 malformed fixture or unsupported profile. Tests: `node --test`.
