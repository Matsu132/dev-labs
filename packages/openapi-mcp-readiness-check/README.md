# OpenAPI to MCP Readiness Check

Check declarative operations in one saved OpenAPI 3 JSON file before generating MCP tool metadata. The checker does not generate tools, invoke endpoints, load credentials, or read referenced files.

```sh
node packages/openapi-mcp-readiness-check/cli.mjs packages/openapi-mcp-readiness-check/fixtures/clean.json
```

Use the pinned repository Node.js 26. Input is one local regular UTF-8 JSON file of at most 256 KiB, with at most 256 Paths entries, 1,024 operations and 128 parameters per list. It inspects standard HTTP operation keys directly under `paths`; callbacks, webhooks and extension methods are outside this profile.

The projected-name check models [FastMCP's documented naming approach](https://github.com/PrefectHQ/fastmcp/blob/main/docs/integrations/openapi.mdx#component-names): keep the part before the first double underscore, replace whitespace, dots and hyphens with underscores, remove other non-ASCII-letter/digit symbols (except underscores), collapse repeated underscores, and trim edge underscores and keep 56 characters. This mirrors the upstream [slug helper](https://github.com/PrefectHQ/fastmcp/blob/main/fastmcp_slim/fastmcp/server/providers/openapi/components.py) for explicit IDs. It flags distinct IDs that project to the same name, but does not emulate generated fallback IDs, custom mappings, version-specific converter behavior, or numeric deduplication. Raw duplicate IDs, missing IDs, long IDs, double underscores, unusable projected names, and missing summary/description get separate codes.

[OpenAPI path parameters](https://spec.openapis.org/oas/v3.1.1.html#path-item-object) may be declared once on the path item or on an operation. The checker compares the effective names against template expressions and reports separate missing/extra counts. It supports inline parameters and a single in-document `#/components/parameters/NAME` reference; other references explicitly make the check incomplete and are never fetched or read. Path Item references are separately reported rather than expanded.

Reports contain stable codes, method/path indexes, portable path templates and operation IDs when safe to display, never documentation bodies, parameter names outside the path template, values, request URLs, security settings or reference strings. Exit status is **0** for no findings, **1** for findings, and **2** for invalid arguments or unreadable/out-of-bounds input. This is a focused readiness profile, not a full OpenAPI validator.
