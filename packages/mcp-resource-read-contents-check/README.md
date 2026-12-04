# Saved MCP resource-read contents check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Supply synthetic JSON only. This checks resource contents from the [2026-07-28 resources/read schema](https://modelcontextprotocol.io/specification/2026-07-28/schema#resourcesread), not URIs on disk, in a catalog, or on a service.

```json
{"version":"2026-07-28","responses":[{"result":{"resultType":"complete","ttlMs":0,"cacheScope":"private","contents":[{"uri":"app://sample/text","mimeType":"text/plain","text":""},{"uri":"app://sample/blob","blob":""}]}}]}
```

Use already identified `resources/read` response envelopes. A complete success needs the explicit discriminator and a contents array. An empty array and empty text/blob strings are accepted. Each entry requires a nonempty URI string, optional MIME string, and exactly one string body of `text` or `blob` in this shape profile. URI and MIME syntax and blob encoding are not validated. Protocol error and interim `input_required` envelopes are counted separately and their bodies are not checked; counts are not full protocol certification. Cache hints, JSON-RPC framing/IDs, existence, and annotations are separate concerns. No references are opened, decoded or contacted.

Limits: one regular UTF-8 file up to 256 KiB; 512 responses and up to 512 entries per complete response. Prints fixed codes, zero-based response/content indexes and category counts, never values. Exit 0 no findings, 1 findings, 2 invalid file/container or unsupported revision. Tests: `node --test`.
