# MCP Knowledge Graph Check

Check a **synthetic**, saved graph JSON file offline. This package uses the field shape of the [MCP Memory reference server's graph](https://github.com/modelcontextprotocol/servers/blob/main/src/memory/README.md). It does not read a live server, a Memory JSONL store, raw RPC envelopes, or any related resources. Use synthetic fixtures only; graph contents can otherwise be sensitive.

From this package on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/valid.json
npm run check -- examples/invalid.json
```

The local UTF-8 JSON object has `entities` (objects with `name`, `entityType`, and a string array `observations`) and `relations` (objects with `from`, `to`, and `relationType`). Optional `requireObservations: true` makes an empty array a finding; it does not assess the truth or meaning of observations. Unknown fields are rejected. Bounds: 4 MiB, 4,096 entities, 16,384 relations, up to 512 observations per entity and 32,768 in total, with at most 2,048 characters per observation and 256 per name/type.

- `DUPLICATE_ENTITY_NAME`: exact name seen at the earlier entity index.
- `MISSING_REQUIRED_OBSERVATIONS`: an empty observation list where required.
- `UNKNOWN_RELATION_ENDPOINT`: a directed relation names an absent entity, identifying only `from` or `to`.
- `DUPLICATE_RELATION`: same ordered pair and exact relation type. A reversed edge is a different relation.
- `RELATION_TYPE_VARIANT`: first occurrence of another spelling matching an earlier type after trimming and lowercasing. This only reports a variation; it never normalizes or merges entries.

Results contain codes, zero-based entity/relation indexes, and fixed endpoint labels. No names, type strings, observations, or paths are printed. Exit 0 means no findings, exit 1 means integrity findings, and exit 2 means malformed or oversized input (structural errors do not expose partial integrity findings). The checker never modifies files and has no dependencies or network access.
