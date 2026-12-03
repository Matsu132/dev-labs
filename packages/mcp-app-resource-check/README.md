# MCP App Resource Check

Review a saved local MCP Apps declaration without opening a UI or reading its payload:

```sh
node packages/mcp-app-resource-check/cli.mjs path/to/saved-fixture.json
node --test packages/mcp-app-resource-check/test/*.test.mjs
```

Build a fixture from a `tools/list` result's `tools` array, a `resources/list` result's `resources` array, and/or a saved `resources/read` result's `contents` array. Include at least one of `resources` or `contents`. Core checks follow the [MCP Apps extension resource and CSP metadata](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx#ui-resources): `ui://` resource identifiers, the exact `text/html;profile=mcp-app` type, and links via `_meta.ui.resourceUri` (or its deprecated flat key when the modern link is absent).

Within a single list or read collection, repeated exact URIs related to an app are flagged. Listing a resource and including its saved read content is expected and does not count as a duplicate. A link must name an app URI present in the saved fixture; this does not establish whether a server currently exposes that resource.

The tool checks declared `_meta.ui.csp.resourceDomains` because these are used for script sources by hosts. All-host and scheme-only source entries are flagged. Scoped wildcard subdomains and concrete HTTP(S) origins are supported; a syntactically valid origin is not an endorsement. This does not parse raw CSP, apply host policies, inspect `text` or `blob`, fetch or decode anything, assess whether an HTML app is safe, or execute any content.

The CLI reads one local regular UTF-8 JSON file of at most 1 MiB. Relevant arrays accept up to 1,000 entries each. Exit `0` is a clean local check, `1` emits findings, and `2` emits a fixed stderr-only input code. Reports provide codes and JSON Pointer locations, never URIs, source values, HTML/body values, arbitrary keys, or local paths.
