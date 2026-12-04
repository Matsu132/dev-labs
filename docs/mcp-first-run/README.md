# First run: check the declaration, call, and result of one MCP tool

This exercise uses a fictional `label_preview` tool. The saved catalog requires a string `label` on requests and a boolean `ok` in successful results. You do not start a server or invoke the tool. For the protocol context, see [MCP Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

## Prepare the existing CLI builds

Run commands from the repository root using the Node.js version in [`.nvmrc`](../../.nvmrc). Use the existing setup for [Catalog Lint](../../packages/mcp-catalog-lint/README.md) and [Result Contract Check](../../packages/mcp-result-contract-check/README.md) if their CLI builds are absent. The first is a root workspace; the second has independent setup. Installing existing dependencies may require registry access; the commands below are offline. [Tool Call Check](../../packages/mcp-tool-call-check/README.md) runs directly without a build.

## Check all three layers

```sh
node packages/mcp-catalog-lint/dist/cli.js --format json docs/mcp-first-run/catalog.json
node packages/mcp-tool-call-check/cli.mjs docs/mcp-first-run/catalog.json docs/mcp-first-run/calls-valid.json
node packages/mcp-result-contract-check/dist/src/cli.js --expect-outcome success --from-catalog docs/mcp-first-run/catalog.json label_preview docs/mcp-first-run/result-valid.json
```

Each command exits **0** and prints `{"findings":[]}`. First the catalog declaration passes, then the supplied argument complies with its input schema, then the saved structured result and matching text fallback comply with its output schema.

## Fail one layer at a time

```sh
node packages/mcp-tool-call-check/cli.mjs docs/mcp-first-run/catalog.json docs/mcp-first-run/calls-bad-argument.json
node packages/mcp-result-contract-check/dist/src/cli.js --expect-outcome success --from-catalog docs/mcp-first-run/catalog.json label_preview docs/mcp-first-run/result-bad-value.json
```

- The bad call changes only `label` from a string to a number. The call checker exits **1** with `ARGUMENT_TYPE`. The declaration and saved good result still pass.
- The bad result changes only `ok` from a boolean to a string, and keeps the text fallback in agreement with that payload. The result checker exits **1** with `SCHEMA_type`. The declaration and saved good call still pass.

Run the whole exercise automatically:

```sh
node --test docs/mcp-first-run/smoke.test.mjs
```

The checks validate these separate artifacts against one declaration. A pass does not prove that a real server ran, produced the result for this request, or behaves the same on other inputs.
