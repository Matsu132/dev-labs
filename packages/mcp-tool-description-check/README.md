# mcp-tool-description-check

An **opt-in editorial quality check** for saved MCP tool catalogs. It is separate from `mcp-catalog-lint`: existing structural checks and defaults are unchanged. [MCP tool definitions](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) document the input fields; the checks below are project heuristics, not protocol requirements or a security/quality guarantee.

From this directory, with the repository's Node version:

```sh
npm test
node dist/cli.mjs examples/catalog.json
```

Pass one local UTF-8 JSON file containing `{"tools":[...]}` (the saved `tools/list` result, not the RPC envelope). The file must be regular and at most 1 MiB, with at most 1,000 tools, and each tool must have a portable name (1–128 ASCII letters, digits, underscores, dots, or hyphens). This is not a structural validator, schema evaluator, or a catalog completeness check.

| Code | Optional editorial heuristic |
| --- | --- |
| `MISSING_TOOL_DESCRIPTION` | Description is absent, non-string, or whitespace only. |
| `SHORT_TOOL_DESCRIPTION` | Nonblank description is fewer than 24 Unicode code points after trimming. |
| `NO_USAGE_CUE` | Nonblank description has none of the English cues: “when”, “whenever”, “use … for/to”, “useful for/when”, “ideal for”, or “best for/when”. This is a literal heuristic; non-English prose or differently phrased usage advice can be flagged. |
| `LONG_TOOL_DESCRIPTION` | Description exceeds the 1,024-code-point soft cap. |
| `UNDOCUMENTED_PARAMETER` | At least one directly declared object-valued `inputSchema.properties` entry has a missing/blank/non-string description. Reports once per tool. Boolean schemas are skipped; no nesting, composition, or reference resolution. |
| `NEAR_DUPLICATE_DESCRIPTION` | Different tool names share either identical descriptions or the same text after replacing each tool's own standalone name. Case and whitespace are normalized; no semantic comparison. |

A JSON report contains `findings` with only tool names and codes; invalid input produces only `INVALID_FIXTURE`, without a name. Exit status 0 is clean, 1 means editorial findings, and 2 means invalid input or CLI usage. Nothing prints descriptions, property names/values, fixture paths, or parse errors. Tools and descriptions are never executed or rewritten. No server, model, or network access.
