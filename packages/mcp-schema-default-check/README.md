# Saved MCP schema default check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Use bounded synthetic input schema declarations, never actual request data. The [JSON Schema annotation reference](https://json-schema.org/understanding-json-schema/reference/annotations) treats `default` as guidance: it is not applied by validation, and agreement with the schema is recommended, not mandatory.

```json
{"schemas":[{"properties":{"example":{"type":"integer","enum":[0,1],"default":0}}}]}
```

Checks only an explicitly present default against a directly declared single JSON Schema type or enum for each top-level property. Missing, null, false and zero remain distinct. Enum comparison is structural (objects ignore key ordering; arrays preserve ordering; numeric -0 and 0 are equivalent). Only local bounded comparison is used, not a schema validator. Direct refs, composition, conditionals and type unions are skipped with a note; other constraints are not considered. A mismatch is informational and never inserts a value, changes a schema, or supplies a required request argument. Invalid supported type/enum declarations encountered during a default check are errors.

Limits: 256 KiB of local UTF-8 JSON, 128 schemas, 256 properties per schema, 128 enum options, depth 24 and 10,000 nodes. Output contains only fixed codes, levels and zero-based schema/property positions. Exit 0 no errors (notes allowed), 1 invalid supported declaration, 2 invalid fixture. No dependency, runtime network, references, or regex execution. Tests: `node --test`.
