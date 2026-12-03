# MCP Catalog Collision Check

Compare saved catalogs before configuring several MCP servers in the same client. This tool reads explicitly provided local JSON files, prints a report, and never contacts or launches a server.

```sh
node packages/mcp-catalog-collision-check/cli.mjs \
  packages/mcp-catalog-collision-check/fixtures/alpha.json \
  packages/mcp-catalog-collision-check/fixtures/beta.json \
  packages/mcp-catalog-collision-check/fixtures/gamma.json
```

Use Node.js 26 as pinned in the repository's `.nvmrc`. Save each snapshot in this normalized format rather than passing a raw protocol envelope:

```json
{
  "label": "catalog-one",
  "tools": [
    { "server": "server-one", "name": "lookup", "description": "A short synthetic description" }
  ]
}
```

Provide 2–16 regular UTF-8 JSON files of at most 256 KiB each and 500 tools per file. Labels must be unique. Labels, server IDs and tool names are 1–64 ASCII letters, digits, underscores, periods or hyphens, starting with a letter or digit. The same server/name pair cannot appear twice in one snapshot. Descriptions are optional strings. Use non-sensitive labels and tool names: these appear in the report.

- `CROSS_CATALOG_NAME`: an exact, case-sensitive tool name appears in multiple catalogs.
- `WITHIN_CATALOG_NAME`: an exact tool name appears under different servers in one catalog.
- `IDENTICAL_DESCRIPTION`: descriptions of multiple tools are identical after lowercasing, trimming and collapsing whitespace. Omitted and blank descriptions do not match. No semantic inference is done.

The JSON report includes tool counts and total original UTF-8 description bytes per catalog. The tool does not print description text, server identifiers, input paths, or unknown metadata. Findings and catalog summaries do not depend on input file order. Exit status is **0** for no findings, **1** for one or more findings, and **2** for invalid arguments or snapshots.
