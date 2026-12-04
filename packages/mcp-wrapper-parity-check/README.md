# mcp-wrapper-parity-check

Compare declarative wrapper metadata against a saved [MCP tools/list](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) result. This is a local name and required-parameter set comparison, not a protocol validator. It does not open, generate, parse, or run wrappers, read any files named in the fixtures, start servers, or connect to a service.

```sh
npm test
node dist/cli.mjs examples/catalog.json examples/in-sync.json
node dist/cli.mjs examples/catalog.json examples/drift.json
```

- First file: `{"tools":[{"name":"list_books","inputSchema":{"type":"object","required":["shelf"]}}]}`. Save the complete, unpaginated result object, not the JSON-RPC envelope. Duplicate catalog names are invalid; this prevents ambiguous matching.
- Second file: `{"wrappers":[{"tool":"list_books","required":["shelf"]}]}`. The metadata is prepared by the caller. Each row declares the exact tool name it forwards to and the exact names it requires, using an empty array if none. Case-sensitive matching; no prefixes or aliases are inferred.
- Only the literal root [JSON Schema `required` keyword](https://json-schema.org/draft/2020-12/json-schema-validation#name-required) is compared (missing means empty). Parameter order is ignored. No validation, schema composition, reference resolution, optional fields, or parameter-type comparison.

| Code | Meaning |
| --- | --- |
| `MISSING_WRAPPER` | A catalog tool has no listed wrapper. |
| `UNKNOWN_FORWARDED_TOOL` | A wrapper points to a tool not in the catalog. |
| `WRAPPER_MISSING_REQUIRED` | The wrapper does not require at least one catalog-required parameter. |
| `WRAPPER_ADDS_REQUIRED` | The wrapper requires at least one parameter absent from the catalog-required set. |
| `DUPLICATE_WRAPPER` | Multiple rows forward to the same tool. This code appears once per repeated tool. |

Findings emit tool names and codes only, never parameter names, descriptions, source, file paths, or malformed input. Each file must be regular UTF-8 JSON (512 KiB max), with up to 1,000 rows and 128 required names per row. Tool names use the 1–128 character portable ASCII subset (letters, digits, underscores, hyphens, dots); parameter names are bounded to 256 UTF-16 code units. Exit status: 0 clean, 1 drift, 2 invalid arguments or fixture.
