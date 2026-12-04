# Saved MCP extension declaration check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Supply synthetic saved capability objects only.

```json
{"version":"2026-07-28","client":{"extensions":{"com.example/demo":{}}},"server":{"extensions":{"com.example/demo":{},"com.example/other":{}}}}
```

The [2026-07-28 versioning spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) requires extension identifiers to follow metadata key naming rules with mandatory prefixes. This bounded profile accepts dot-separated prefix labels with a slash followed by a nonempty name. Extension settings must be objects; `{}` means support without further settings and is not missing. If the extension map is omitted, that side advertises none. Exact IDs are compared case-sensitively. A malformed declaration is not counted as valid support on either side; if the other side has a malformed declaration for the same ID, the shape finding is emitted instead of a misleading one-side-only observation.

Common/one-side diagnostics record declaration presence only. They neither assert interoperable settings nor attempt negotiation. A setting object's inner content is ignored; version negotiation, fallback, installing extensions, executing or contacting services are out of scope. No identifiers or settings are printed. Reports are fixed code and zero-based object enumeration indexes for each side.

Limits: 256 KiB of local UTF-8 JSON, 256 extensions per capability object, 192 characters per identifier. Exit 0 valid declarations (including one-sided); 1 invalid identifier/settings; 2 malformed fixture container/unsupported revision. Tests: `node --test`.
