# MCP Eval Catalog Consistency Check

Check that saved evaluation task definitions still refer to available tool names before running an evaluation. This does not execute tasks, replay prompts, call a model or server, evaluate checkers, or score results.

```sh
node packages/mcp-eval-catalog-consistency-check/cli.mjs \
  packages/mcp-eval-catalog-consistency-check/fixtures/consistent.json \
  --catalog sample packages/mcp-eval-catalog-consistency-check/fixtures/catalog.json
```

Use the repository's pinned Node.js 26. Pass one saved task set and explicitly bind up to 16 saved catalog files by server name. A catalog uses the same top-level `tools` list shape as [Catalog Lint](../mcp-catalog-lint/README.md); save the JSON-RPC `result` object rather than the full response. An empty `tools` list is known empty, different from a missing binding. This check only reads names; it does not validate tool schemas.

The local task format is `{"tasks":[{"id":"sample-task","server":"sample","promptPresent":true,"checkerKind":"tool-use","allowedTools":["fixture_lookup"]}]}`. IDs, server names and tool names are case-sensitive and must contain 1–128 ASCII letters, digits, dots, underscores or hyphens. Keep only non-sensitive identifiers here: the report includes these metadata values. The prompt is represented only by a boolean: any prompt or checker body supplied as an extra field is ignored. Omitting `allowedTools` represents no explicit restriction; `[]` prohibits all tools. Allowed checker labels are `tool-use` (requires tool use), `exact-text`, and `structured-result` (neither requires tool use). This vocabulary is local, not a universal benchmark format.

Each input must be a regular UTF-8 JSON file no larger than 256 KiB. A task set holds 1–500 tasks, each with up to 128 explicitly allowed tools; each catalog holds up to 500 unique tools. Reports have fixed codes and task indexes, and never include prompts, schemas, checker contents, paths or unknown checker values.

Exit states: **0** `consistent`, **1** `findings` (such as duplicate IDs, missing/unknown checkers, disallowed empty allowlists or stale named tools), **2** invalid input/arguments, **3** `unknown` (missing catalog bindings are the only findings). If missing catalogs coexist with confirmed defects, exit 1 and include both groups of findings.
