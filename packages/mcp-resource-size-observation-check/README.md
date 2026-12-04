# Saved MCP resource size observations

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Use synthetic size metadata only; the tool does not read, measure, retrieve or decode a resource.

```json
{"version":"2026-07-28","rows":[{"catalogSize":0,"measurement":{"basis":"raw_bytes","count":0}},{"catalogSize":8,"measurement":{"basis":"encoded_bytes","count":8}},{"catalogSize":2}]}
```

The [dated Resource schema](https://modelcontextprotocol.io/specification/2026-07-28/schema#resource) describes optional `size` as the bytes of raw resource data before Base64 encoding or tokenization, if known. Each fixture row pairs a catalog's `catalogSize` with an independently supplied saved `measurement` for the same synthetic resource snapshot; the tool does not infer pairing. Both counts, when present, must be nonnegative safe integers in this bounded profile. Zero is a value, not missing. A `raw_bytes` measurement can match or differ; `encoded_bytes`, `characters` and `tokens` are valid but incomparable even if the numbers happen to be equal. Omitted catalog declaration and omitted measurement are separate notes, with omitted catalog size taking precedence when both are missing.

Only one regular local UTF-8 JSON fixture file is read, with a 256 KiB and 512 row cap. No URI, path, resource content, or stored number is accepted in diagnostics; reports contain fixed codes, levels and zero-based row indexes. Exit 0 no errors, 1 mismatch or invalid count/measurement, 2 invalid fixture/revision. Tests: `node --test`.
