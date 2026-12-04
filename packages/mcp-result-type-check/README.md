# Saved MCP wire result type check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. For each synthetic successful wire response, preserve the raw location `response.result.resultType` but remove every other protocol or payload field. Do not supply a post-SDK value or a full captured response.

```json
{"recognizedExtensionTypes":["com.example/extra"],"rows":[{"version":"2026-07-28","response":{"result":{"resultType":"complete"}}},{"version":"2026-07-28","response":{"result":{"resultType":"com.example/extra"}}},{"version":"2025-11-25","response":{"result":{}}}]}
```

The [2026-07-28 result discriminator rules](https://modelcontextprotocol.io/specification/2026-07-28/basic#resulttype) require `resultType` for new servers and allow the core `complete` and `input_required` kinds plus recognized extensions. Supply only explicitly recognized extension type strings for the synthetic client profile; this checker does not infer extension negotiations or load extensions. A missing discriminator on a historical result is an informational `LEGACY_IMPLICIT_COMPLETE` note, unlike `MISSING_MODERN_RESULT_TYPE`. An explicit unknown or mistyped value is always a finding. Supported historical revisions are 2024-11-05, 2025-03-26, 2025-06-18, and 2025-11-25.

The sample profile checks successful response discriminators only, not error envelopes, request matching, SDK projection, content, or input-required payloads. Caps: one regular UTF-8 JSON file up to 256 KiB, 512 response rows, 128 extension tags and 128 characters per tag. Fixed codes, levels and zero-based indexes only. Exit 0 no errors (notes allowed), 1 findings with errors, 2 malformed fixture/unsupported revision. Tests: `node --test`.
