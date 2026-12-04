# dev-labs Offline MCP

Local stdio facade over eight existing checkers. Catalog Lint already has a separate MCP entry point. This aggregate accepts caller-supplied synthetic JSON, never paths, and only calls pure checker exports. It does not launch checker CLIs, fetch URLs, connect to servers, write files, or publish anything. Do not send personal data or production logs. Use this server from a trusted local checkout.

On pinned Node 26, from the root run `npm ci --ignore-scripts --no-audit --no-fund` then `npm --prefix packages/dev-labs-offline-mcp run build`. The build uses the locked root dependency tree (including Ajv) and the already-declared TypeScript 7 compiler. Run `npm --prefix packages/dev-labs-offline-mcp test` for real stdio tests. Start with `node packages/dev-labs-offline-mcp/bin/mcp.mjs`.

Example local MCP host configuration (Claude Desktop JSON; replace the path and use pinned Node on PATH):
```json
{"mcpServers":{"dev-labs":{"command":"node","args":["/absolute/path/to/dev-labs/packages/dev-labs-offline-mcp/bin/mcp.mjs"]}}}
```

Every call takes `{"fixture":...}`. Default modes only; standalone checkers keep their additional flags and alternate adapters.

| Tool | Fixture (parsed JSON, not filenames) |
| --- | --- |
| lint_catalog | `{catalog,outputSchemaProfile?}` where catalog is the CLI saved catalog. |
| check_result | `{result,schema?,expectedOutcome?}` where result and schema are the CLI standalone objects. |
| check_resource_routes | Resource route checker's default `{templates,samples,staticResources?,requireCoverage?}` fixture. |
| check_annotation_behavior | Annotation behavior checker's default saved snapshot fixture. |
| check_subscription | Subscription contract checker's `{capabilities,requested,honored}` fixture. |
| check_pagination | `{pages:[{items:[{id}],nextCursor?}]}`. Pages are an in-memory ordered sequence; no endpoint or callback from user input. |
| check_origin_policy | `{policy:{hosts,origins},headers:{host?,origin?}}`. Synthetic strings only; no host resolution. |
| check_tool_pin | `{pin,previous,candidate}`; supply an independently approved pin/baseline. No automatic approval or invocation. |

Reports preserve upstream finding codes and severity, but omit paths/messages; origin and pin preserve their existing decision/category vocabulary. Pagination returns a count on success, never item contents. Invalid/out-of-profile fixture errors are fixed MCP tool errors. Result schemas are restricted to bounded basic object/array/value validation (no regular expressions, references or combinators). Wire messages are one UTF-8 JSON message per line, at most 64 KiB, depth 24 and 4096 JSON nodes; out-of-profile wire input ends the local session. Reports are bounded to 64 KiB. The registry manifest is a local preflight candidate; its package coordinate is not published, ownership/reachability are not validated, and nothing is submitted.

Local registry lint: `node packages/mcp-registry-manifest-check/cli.mjs packages/dev-labs-offline-mcp/server.json`.
