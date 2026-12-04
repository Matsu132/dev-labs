# MCP Result Contract Check

Offline developer CLI and TypeScript library for checking recorded MCP tool results against JSON Schema 2020-12 by default or explicitly declared draft-07. No network calls or tool execution. Successful results are schema-checked; tool errors skip the success schema. Missing matching JSON text fallback is a warning by default. This is not a full MCP envelope validator; asynchronous schemas, remote references and unsupported schema keywords fail closed. Use trusted schemas and bounded fixtures.

## Quick start / 日本語導入

Node.js 26 LTSを用意し、以下を実行してください。

```sh
cd packages/mcp-result-contract-check
npm install --ignore-scripts --workspaces=false
npm run build
npm run check -- examples/schema.json examples/result.json
```

### Schema dialects

Schemas without `$schema` use JSON Schema 2020-12. To select draft-07, declare `"$schema": "http://json-schema.org/draft-07/schema#"` (the HTTPS spelling and either spelling without the trailing `#` are also accepted). This applies to both isolated schemas and a catalog-selected `outputSchema`. Unsupported dialects keep the existing invalid-schema behavior. Neither validator fetches external references.

### Use the exit status in CI

| Exit status | What it means | What to do |
| --- | --- | --- |
| `0` | No error findings. There may be warnings. | Read `findings` if your policy also tracks warnings. |
| `1` | The file could be read, but validation returned at least one error (or a warning with `--fail-on-warning`). A valid JSON document with an invalid result or unsupported schema also exits 1. | Inspect the finding code and, if present, its JSON path. |
| `2` | Missing CLI arguments, unreadable files, malformed JSON, or an invalid catalog selection. | Fix the invocation or repair the fixture before retrying. |

Use `--fail-on-warning` before the file arguments when your CI requires the text fallback as well:

```sh
npm run check -- --fail-on-warning examples/schema.json examples/result.json
```

The JSON report and finding severities do not change. Only the exit status changes for warning-only results.

Use `--expect-outcome success` for a positive smoke test, or `--expect-outcome tool-error` for a fixture that should fail inside the tool:

```sh
npm run check -- --expect-outcome success --fail-on-warning examples/schema.json examples/result.json
```

A result with omitted or false `isError` is a success; `isError: true` is a tool error and still skips success-schema validation. An outcome mismatch reports `UNEXPECTED_OUTCOME` and exits 1, without including the payload. Without this option, both outcomes remain acceptable if their applicable checks pass.

If the tool has no output schema, use a literal `-` in place of the schema path:

```sh
npm run check -- - examples/result.json
```

This still checks basic result shape and may warn about a missing matching JSON text fallback. The `-` is not a request to read from stdin. Reports omit result values. Not published to npm.

### Check against a saved tool catalog

Use a normalized local `tools/list` object with a top-level `tools` array. Name the tool exactly, including letter case:

```sh
npm run check -- --expect-outcome success --from-catalog examples/catalog.json example_tool examples/result.json
```

The CLI requires one matching named declaration with an object `outputSchema` supported by the existing validator. Missing names, duplicate matches, missing or invalid schemas, and raw JSON-RPC or Inspector envelopes are invalid input (exit 2), not schema-free mode. A result failing against a valid selected schema exits 1. As with standalone mode, a valid tool-error result skips the success schema. Catalog mode reports severity and finding codes only to avoid disclosing tool names, field paths, or payloads. Both existing outcome and warning flags work in this mode.

### Check a saved JSON-RPC tool result

Use `--jsonrpc-result` when the local result file contains one JSON-RPC 2.0 response rather than a bare result. The response must have a string or safe-integer `id` (including zero) and one object `result`. The adapter does not match a request or decode a capture format.

```sh
npm run check -- --jsonrpc-result examples/schema.json examples/rpc-result.json
```

A protocol-level error response exits 2 with `RPC_ERROR_RESPONSE`, distinct from nested tool results with `isError: true`, which still follow the normal tool-error policy. Other invalid envelopes also exit 2. Response IDs, values, messages and finding paths are never printed in this mode. With no flag, the CLI still expects a bare result.

### Check a batch of saved results

Use `--batch` to check 2–64 explicit local result files against one schema or catalog selection. Each batch input (including a shared schema or catalog file) must be a regular file no larger than 1 MiB. The limit is enforced while reading. The same warning, outcome, and JSON-RPC options apply to every result.

```sh
npm run check -- --batch --fail-on-warning examples/schema.json fixture-a.json fixture-b.json
npm run check -- --batch --from-catalog examples/catalog.json example_tool fixture-a.json fixture-b.json
```

The report is `{"results":[...]}` with zero-based indexes in input order and only finding codes and severities. Invalid input files or invalid JSON-RPC envelopes leave redacted per-row findings and do not stop later entries. Invalid input exits 2 even if another result violates the contract (exit 1). Unreadable or unselectable shared input exits 2 without a per-result report. Single-file mode and its output are unchanged.

### Check image and audio block shapes

Use `--check-content-block-shapes` to require string `data` and `mimeType` fields on each image and audio block. A malformed block yields a fixed `INVALID_IMAGE_CONTENT` or `INVALID_AUDIO_CONTENT` error, at most once per type and without field values or paths. The checker does not decode data, validate MIME syntax or the encoding, fetch resources, or inspect extension blocks. Existing text checks and default behavior are unchanged. The option works with standalone, saved catalog, JSON-RPC, and batch inputs, including tool-error results.

```sh
npm run check -- --check-content-block-shapes - examples/media-result.json
```

### Redact paths in shared reports

Use `--redact-paths` to emit only finding codes and severities. This is useful with standalone schemas, where validation paths may include dynamic keys from the result, and with schema-free checks. Findings, order, and exit status are unchanged. Without the flag, standalone and schema-free checks retain their existing paths; catalog reports are already redacted.

```sh
npm run check -- --redact-paths examples/schema.json examples/result.json
```

Reference: https://modelcontextprotocol.io/specification/2026-07-28/server/tools

Dependencies: Ajv (MIT); development tooling uses permissive OSS licenses.

Use `--check-resource-block-shapes` (library: `checkResourceBlockShapes`) to opt into basic `resource_link` and embedded `resource` block checks. Links need nonempty string `uri` and `name`. Embedded blocks need a nested resource with nonempty string `uri` and exactly one string `text` or `blob`. If present, `mimeType` must be a string in either form. The checker reports at most one fixed `INVALID_RESOURCE_LINK_CONTENT` and `INVALID_EMBEDDED_RESOURCE_CONTENT` finding each, with no path or payload. Unlisted links are allowed; nothing is fetched, decoded, or matched against a resource catalog. URI/MIME syntax and payload encoding are not validated. This flag is independent of the image/audio flag and works with the same CLI modes, including tool errors.
