# MCP Schema Local Ref Check

Check explicitly authored `$ref` strings in saved MCP tool schemas before using them. This is local structural inspection, not JSON Schema validation. It never fetches a URI or another file, expands references, evaluates a schema, runs validators or calls an MCP server.

```sh
npm test
npm run check -- examples/catalog.json
```

Provide a saved JSON object with a `tools` array (for example, the result body of [MCP tools/list](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#listing-tools)); a JSON-RPC envelope is not this profile. Each declared `inputSchema` and `outputSchema` is inspected as its own document. Traversal is limited to familiar schema positions such as `$defs`, `properties`, `items`, applicator arrays, and selected standard subschema keywords. It does not treat `examples`, `default`, extensions or annotations as schemas. This is a practical shared subset of recent and common older dialects, not dialect-aware validation.

[RFC 6901](https://www.rfc-editor.org/rfc/rfc6901.html#section-6) fragment pointers use UTF-8 percent decoding, then split on slashes, then decode `~1` and `~0` in that order. `#` points to the same schema root. A target is schema-shaped if it is an object or a Boolean, regardless of whether valid under a particular dialect or situated in a standard schema position. Each pointer walks only its explicit components; this checker never follows the target's own references as part of dereferencing.

Output has one `references` row per visited `$ref`, with zero-based tool and per-field reference positions, a fixed schema field, and a stable code. The traversal order is by documented source keyword groups and input order within each group; do not assume reference positions match text lines. No input strings, keys, paths or pointer values are printed.

| Code | Meaning |
| --- | --- |
| `FOUND_SCHEMA_SHAPE` | Pointer targets an object or Boolean. |
| `MISSING_TARGET` | A member/index is missing or traversal stops at a scalar. |
| `TARGET_NOT_SCHEMA_SHAPE` | Pointer exists but targets a string, number, null or array. |
| `INVALID_REFERENCE` | Nonstring value or malformed URI fragment/pointer escape. |
| `UNSUPPORTED_REFERENCE` | A nonfragment URI reference or a named anchor. |
| `UNSUPPORTED_BASE` | A recognized schema root/subschema along the source or target scope declares `$id` or legacy `id`; no rebasing is attempted. |

Dynamic/recursive reference keywords are outside the profile. Use small, authorized synthetic inputs (256 KiB, 512 tools and 1,024 inspected references maximum). Exit 0 means all inspected references were found with schema shape (including an empty reference set), 1 means at least one other reference code, and 2 means invalid, unreadable, or out-of-profile input.
