# MCP Documentation Version Check

Check whether saved sample results claim the versions declared in a local documentation catalog. No live MCP queries or documentation retrieval are performed.

```sh
node packages/mcp-doc-version-check/cli.mjs \
  packages/mcp-doc-version-check/fixtures/catalog.json \
  packages/mcp-doc-version-check/fixtures/result-a.json
```

Use the Node.js 26 version pinned in the repository. Supply one catalog with a `libraries` array and one to fifteen sample files with `results` arrays. Both arrays contain objects with a `library` string and a `version` string. Each array must have 1–500 entries in a regular UTF-8 JSON file of at most 256 KiB. Catalog identifiers must be unique. Use non-sensitive identifiers of 1–64 ASCII letters, digits, periods, hyphens or underscores, beginning with a letter or digit; they are case-sensitive and printed in the report. Each result library must be in the catalog. Other fields are ignored.

- `CATALOG_VERSION_NOT_EXACT`: a floating tag (such as `latest`) or a local selector instead of a complete canonical SemVer string. The checker recognizes bare partials, wildcards, a leading `v` form, caret/tilde/comparator sets, hyphen intervals and OR syntax; it never attempts to resolve them.
- `RESULT_VERSION_MISSING`: missing field, null, or empty version in a result.
- `RESULT_VERSION_MISMATCH`: against an exact catalog version, a result uses a non-exact selector or a different exact version. Complete versions include optional prerelease and build metadata, and comparison is literal.

Findings are sorted and deduplicated by code and library. The report does not expose raw version strings, document text, source paths or unknown metadata. This checks fixture consistency, not the accuracy or freshness of documentation. Exit codes: **0** for a clean comparison, **1** for findings, **2** for invalid usage or snapshots (including a malformed version; invalid input suppresses partial findings).
