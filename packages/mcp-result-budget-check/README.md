# MCP Result Budget Check

Check size policies against synthetic saved MCP results without running a tool, sending a request, or printing the payload. It is not a result schema validator and does not estimate tokens, latency, or context cost.

## Use

From this package on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/exact-budget.json
npm run check -- examples/one-byte-over.json
```

Supply one regular local UTF-8 JSON file with a `policy` and nonempty `results` array. Policy requires positive safe integers `maxResultBytes` and `maxBlockBytes`, with optional `maxBase64BytesByMime` (up to 64 simple MIME type keys, matched case-insensitively). Each saved result has a `content` array. Output uses zero-based result/block indexes and measured sizes only.

| Code | Measurement |
| --- | --- |
| `RESULT_OVER_BUDGET` | UTF-8 bytes of the compact serialized JSON result, including `structuredContent` and metadata when present. |
| `BLOCK_OVER_BUDGET` | UTF-8 bytes of one block's compact serialized JSON. |
| `BASE64_OVER_BUDGET` | ASCII bytes of a canonical standard base64 string on image/audio data or an embedded resource blob, measured without decoding. The MIME-specific cap overrides the general block cap for this metric only. The finding also includes the size before encoding from length and padding. A missing embedded-resource MIME type uses `application/octet-stream`. |
| `LOW_DENSITY_TEXT` | A text block of at least 64 Unicode code points dominated (at least 80%) by whitespace, one dominant code point, or exact matches 1–8 positions back (the best single lag is counted). Informational only; this is not a measure of semantic content. |

Exact limits pass. A budget excess exits 1; valid input without excess exits 0 (possibly with low-density warnings); unexpected shape, unsupported binary metadata, nonfinite numbers, or input limits exit 2. The CLI accepts up to 8 MiB, 128 results, 256 blocks per result, and 4,096 blocks in total. Parsed JSON is limited to depth 32 and 100,000 values. Generic block types contribute to serialized byte totals without specialized checks. Pretty-printing whitespace outside values is excluded from measurement. There are no network calls or dependencies.
