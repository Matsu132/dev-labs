# mcp-catalog-lint

A tiny TypeScript developer plugin to statically lint MCP `tools/list`, `resources/list`, `prompts/list`, and `resources/templates/list` catalog snapshots. Detects duplicate names, malformed schemas, and missing resource URIs before they reach an MCP client.

## Why

The MCP TypeScript SDK has open discussions about validating peer declarations and catalog pagination. This tool addresses a deliberately smaller, offline use case: reviewing a **single JSON snapshot**, without connecting to a live MCP server or executing any tools.

References:
- https://github.com/modelcontextprotocol/typescript-sdk/issues/2777
- https://github.com/modelcontextprotocol/typescript-sdk/issues/2352
- https://github.com/modelcontextprotocol/typescript-sdk

## Install and test

Use Node.js 26 LTS. Run these commands from the repository root.

```sh
npm ci
npm run lint --workspace=mcp-catalog-lint
npm run typecheck --workspace=mcp-catalog-lint
npm test --workspace=mcp-catalog-lint
npm audit
npm run lint:example --workspace=mcp-catalog-lint
```

The workspace uses TypeScript 7 for builds and type checks. The root TypeScript 6 dependency satisfies the current `typescript-eslint` peer requirement for linting. CI runs the compiled tool on Node.js 26.

## Codex

Install Git and Node.js 26 LTS. Run this once to register the stdio server:

```sh
codex mcp add mcp-catalog-lint -- npm exec --yes --package=git+https://github.com/Matsu132/dev-labs.git#main -- mcp-catalog-lint
```

In Codex desktop, you can also open Settings → MCP servers → Add server, select STDIO, and set the command to `npm` with these arguments in order:

```text
exec
--yes
--package=git+https://github.com/Matsu132/dev-labs.git#main
--
mcp-catalog-lint
```

Restart Codex after saving. npm fetches and caches the code from GitHub and builds it on first use. Codex runs it locally over stdio. The tool `lint_catalog` accepts a `catalog` JSON value such as `{"tools":[{"name":"hello","inputSchema":{"type":"object"}}]}` and returns `{"findings":[]}` for a clean catalog. The tool checks the supplied snapshot without opening files or connecting to other MCP servers.

## CLI usage

Export or save a JSON object with at least one top-level `tools`, `resources`, `prompts`, or `resourceTemplates` array, then run the command below. For a JSON-RPC list response, save its `result` object rather than the whole response. An explicitly empty array such as `{"tools":[]}` is valid; `{}` is not.

```sh
node packages/mcp-catalog-lint/dist/cli.js packages/mcp-catalog-lint/examples/catalog.json
```

Exit codes: `0` clean, `1` lint findings, `2` invalid input/file. The library function `lintCatalog(value)` returns structured findings. Both the CLI and MCP tool validate snapshots and check basic schema shape. They do not verify pagination or remote connectivity.

For CI or a program that consumes findings, request a single JSON report:
```sh
node packages/mcp-catalog-lint/dist/cli.js --format json packages/mcp-catalog-lint/examples/catalog.json
```
The default is text. JSON mode prints an object with a `findings` array; each finding includes `code`, `path`, and `message`. A clean catalog has `{"findings":[]}`. Exit codes are the same in either format. Bad arguments, unreadable files, and malformed JSON produce diagnostics on stderr and no partial JSON on stdout. File diagnostics distinguish unreadable input from invalid JSON or an invalid Inspector envelope without printing the path or any input text.

### Local SARIF reports

Use `--format sarif` for one [SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html) JSON report:

```sh
node packages/mcp-catalog-lint/dist/cli.js --format sarif catalog.json > catalog.sarif
```

The report uses existing finding codes as rule IDs and indexed catalog paths as logical locations. It includes no input paths or values, fabricated file positions, uploads, or hosted integration. A clean catalog emits a run with no results and exits 0; findings still exit 1 and unreadable or malformed input exits 2 without a report. These logical-only results are intended for local consumers, not guaranteed to satisfy hosted upload validation.

### Require one list kind in CI

With `--expect-group tools|resources|prompts|resourceTemplates`, require the selected group to be the only catalog group in the snapshot. An empty array is valid, but a different or mixed catalog produces an `EXPECTED_GROUP` finding and exit 1. Other metadata is permitted.

```sh
node packages/mcp-catalog-lint/dist/cli.js --expect-group resourceTemplates templates.json
printf '%s' '{"result":{"resourceTemplates":[]},"appInfo":{}}' |
  node packages/mcp-catalog-lint/dist/cli.js --input-format inspector-json --expect-group resourceTemplates -
```

This assertion is opt-in and works with the existing input and report formats. Without it, mixed snapshots still work normally.

### Output schema profiles

The default `legacy` profile requires each tool output schema to declare root `type: "object"`. For a snapshot targeting [MCP 2026-07-28](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/server/tools.mdx#output-schema), select the newer output-schema shape explicitly:

```sh
node packages/mcp-catalog-lint/dist/cli.js --output-schema-profile 2026-07-28 catalog.json
```

The library accepts `lintCatalog(catalog, '2026-07-28')`; the local MCP tool accepts an optional `outputSchemaProfile` argument of the same value. The newer mode allows Boolean or object JSON Schemas, including schemas for array/scalar outputs, without evaluating any schema or resolving references. It does not change input schema rules, catalog input formats, or report shape.

### Icon metadata shape

Use `--check-icons` to validate optional [MCP icon metadata](https://modelcontextprotocol.io/specification/2026-07-28/basic/index#icons) in tools, prompts, static resources and templates. The checks cover array and object shape, nonblank `src`, `theme` of `light` or `dark`, and sizes of `any` or positive dimensions such as `48x48`. Default linting is unchanged. In the library pass `{checkIcons: true}` as the third argument; the local MCP tool accepts a `checkIcons` Boolean.

This is not a safety or rendering check: it does not resolve, request or decode sources, verify MIME type, or validate image contents. Findings do not contain icon contents or source values.

### Tool name portability

Use `--portable-tool-names` to enforce the [MCP tool-name recommendations](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#tool-names) as lint findings. A portable tool name is 1–128 ASCII characters: letters, digits, underscore, hyphen, or dot. The check uses the original, case-sensitive name and never trims, rewrites, or prefixes it. Unsupported characters receive a character finding before the ASCII length check.

The default remains unchanged. In the library use `lintCatalog(catalog, 'legacy', {portableToolNames: true})`; in the local MCP tool specify `portableToolNames: true`. This check is independent of the output schema profile and applies only to tool names.

### Read from stdin

Pass an explicit `-` to read one UTF-8 JSON document from stdin instead of a file. Regular file inputs are unchanged. For example:

```sh
printf '%s' '{"tools":[]}' | node packages/mcp-catalog-lint/dist/cli.js -
printf '%s' '{"result":{"tools":[]}}' | node packages/mcp-catalog-lint/dist/cli.js --input-format inspector-json --format json -
```

Stdin is limited to 1,048,576 bytes (1 MiB), including any whitespace. An empty, unreadable, malformed or oversized stream, or an invalid Inspector envelope, exits 2 with a diagnostic on stderr and no echoed input. Valid JSON is linted normally: findings still exit 1. Use a named file for larger snapshots or `./-` for a file literally named `-`.

### Static resource identities

Within `resources`, a repeated nonblank URI is a `DUPLICATE_URI` finding at the later index. This check compares exact strings, never prints the URI, and does not infer equivalents or cross-check template URIs. Existing resource name checks still apply.

### Resource template snapshots

Save a `resources/templates/list` result such as `{"resourceTemplates":[{"name":"Document","uriTemplate":"docs:///{id}"}]}`. A template needs a nonblank name and URI template. Catalog Lint reports exact duplicate `uriTemplate` strings within the list, but distinct templates may share a display name. It does not expand the template or infer overlapping routes.

### Saved Inspector JSON input

For a local file containing the [Inspector CLI one-shot JSON output](https://github.com/modelcontextprotocol/inspector/blob/main/specification/v2_cli_v2.md) (for example, `{"result":{"tools":[]}}`), opt in to reading the `result` object:

```sh
node packages/mcp-catalog-lint/dist/cli.js --input-format inspector-json --format json inspector.json
```

`--input-format inspector-json` changes only how the saved input is read; `--format json` independently selects the report format. Bare snapshots still use the default `--input-format snapshot`. Unrelated or malformed Inspector results exit with status 2. Catalog findings refer to paths within the extracted result. The CLI does not run Inspector or contact any MCP server.

### Prompt argument declarations

When a prompt declares `arguments`, Catalog Lint expects an array of objects with nonblank names, optional string descriptions, and optional Boolean `required` flags. Exact duplicate argument names are reported at later positions within the same prompt. Omitting `arguments` or giving an empty array is valid. The linter does not retrieve or run prompts.

### Optional resource metadata

Static resource `size` is an optional byte count. When supplied, it must be a nonnegative JavaScript safe integer, including zero. Static resources and templates may also declare `mimeType`; the linter checks [media type name syntax](https://www.rfc-editor.org/rfc/rfc6838#section-4.2) in `type/subtype` form, with optional token or quoted parameters. It does not look up registrations, compare declared sizes with actual bytes, validate parameter semantics, or fetch resources. The reports identify locations without including resource metadata values.

## 日本語の導入

MCPの `tools/list` などのJSONスナップショットを静的検査する開発用ツールです。ツール名の重複、入力・出力スキーマの基本的な形式、Resource URIの欠落を確認します。MCPサーバーには接続せず、ツールも実行しません。`npm ci && npm test --workspace=mcp-catalog-lint` で検証できます。

## Security and license

The lint tool checks its input locally. npm contacts GitHub and the npm registry to install the server. Review JSON snapshots before sharing; they may contain sensitive descriptions. MIT licensed. CI installs locked development dependencies from npm. No npm package published.
