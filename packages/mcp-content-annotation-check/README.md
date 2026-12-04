# Saved MCP content annotations check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Use a synthetic JSON file only. This checks the [2026-07-28 Annotations schema](https://modelcontextprotocol.io/specification/2026-07-28/schema#annotations), not tool capability/behavior hints, URI metadata, or payloads.

```json
{"version":"2026-07-28","items":[{"kind":"resource","annotations":{"audience":["user"],"priority":0.2,"lastModified":"2024-02-29T13:20:00+09:00"}},{"kind":"content"}]}
```

Omitted annotations and omitted fields are valid. If present, annotations must be an object, audience an array of `user` and/or `assistant` entries (an empty array is accepted), priority a finite JSON number, and lastModified a string. An out-of-range priority (outside the 0–1 profile) or a timestamp outside the checked ISO 8601 profile is a note, not a type error. The timestamp profile understands calendar date + clock time + explicit UTC or numeric offset, optionally fractional seconds. It intentionally does not handle leap seconds, date-only forms, or expanded ISO 8601 years. Unknown fields, actual timestamps, and interpretation by hosts are not checked. No content, references, named files, or runtime state are accessed.

Limits: one regular UTF-8 JSON file, 256 KiB, up to 512 rows. Reports only fixed codes, levels and zero-based indexes. Exit 0 no errors including notes only, 1 type/role findings, 2 malformed fixture or unsupported revision. Tests: `node --test`.
