# MCP Annotation Behavior Check

Offline fixture-based behavioral checks for MCP tool annotations. Unlike catalog linting, this compares observed state before and after calls, including a repeat with identical arguments. No MCP connection or tool execution, no runtime dependencies.

Use plain JSON objects mapping stable resource IDs to complete resource values. In library calls, snapshots and annotations must be records, not maps, dates, arrays, or class instances. Capture isolated snapshots after successful calls; do not include credentials. A read-only call must preserve state; a non-destructive write must preserve every existing resource and its value; an idempotent write must preserve state on repetition. Missing repeat evidence or read-only hint produces warnings. Nested edits count as changes to the resource; choose resource granularity appropriately. This cannot prove behavior for all inputs, observe transient effects or check openWorldHint. Never use this as an authorization gate.

## Quick start / 日本語導入
Node.js 26 LTSで、実行前・実行後・同一引数での再実行後の状態をJSONに保存して検証します。
```sh
cd packages/mcp-annotation-behavior-check
npm install --ignore-scripts --workspaces=false
npm run build
npm run check -- examples/additive.json
```
Exit codes: 0 no errors, 1 observed violation, 2 invalid fixture/input. Reports contain codes only.

### Require repeat evidence in CI

Use `--require-repeat-evidence` to exit 1 when a tool treated as a write claims idempotency but the fixture has no repeat observation (`REPEAT_NOT_OBSERVED`). The default still treats this as a warning. Finding severities and report shape do not change, other warnings do not fail this policy, and invalid input still exits 2.

```sh
npm run check -- --require-repeat-evidence fixtures/write.json
npm run check -- --require-repeat-evidence --batch fixtures/write.json fixtures/additive.json
```

Checking an observed repeat is not proof of idempotency or safety. The checker never invokes the tool.

### Check multiple recorded repeats

In a fixture, provide the original `after` snapshot and either the legacy `afterRepeat` record or an ordered `afterRepeats` array with 1–32 records. Do not supply both fields. An empty, oversized, or malformed array is invalid input (exit 2).

Each snapshot represents the state after another observed call with identical arguments. Read-only and idempotent checks inspect every submitted repeat. A non-destructive write must preserve resources at each consecutive transition, including resources first added by an earlier repeat. Findings keep their existing codes and each violation class is reported at most once. The checker does not issue calls or prove future behavior.

### Require a read-only declaration in CI

Use `--require-readonly-declaration` to exit 1 when the fixture omits `readOnlyHint` (`READ_ONLY_UNSPECIFIED`). Both Boolean values count as declarations. This changes only exit status; it does not change the findings, verify a hint's truth, or authorize a call. It works with the repeat-evidence option in either order, before the fixture path or `--batch`. Invalid input still exits 2.

```sh
npm run check -- --require-readonly-declaration examples/additive.json
npm run check -- --require-readonly-declaration --require-repeat-evidence --batch fixtures/write.json fixtures/additive.json
```

### Verify an intentional negative example

Use `--expect-finding` with one explicit fixture when a synthetic example is supposed to report a particular finding:

```sh
npm run check -- --expect-finding READ_ONLY_MUTATION examples/read-only-negative.json
```

Supported codes are `READ_ONLY_MUTATION`, `NON_ADDITIVE_CHANGE`, `NON_IDEMPOTENT_CHANGE`, `REPEAT_NOT_OBSERVED`, and `READ_ONLY_UNSPECIFIED`. The assertion exits 0 only when the named finding appears and no other error (or warning made blocking by a `--require-*` option) occurs. A missing or wrong finding, or an additional blocking finding, exits 1. The ordinary JSON findings and their severities are not rewritten. Invalid fixtures and arguments still exit 2; `INVALID_FIXTURE` can never be an expected finding. This option is not available in batch mode.

### Batch checks

```sh
npm run check -- --batch fixtures/read-only.json fixtures/additive.json
```

Pass between 2 and 64 explicit file paths. Batch output is a single `{"results":[...]}` JSON object; each entry has a zero-based input `index` and its `findings`. The report does not include file paths or fixture values. A malformed, unreadable or invalid fixture yields `INVALID_FIXTURE` for its own entry and does not stop later entries from being checked. The combined exit code is 2 if any input is invalid, otherwise 1 if any case violates an annotation, otherwise 0. The original single-file output is unchanged.

Each fixture must be a regular file and be at most 1 MiB (1,048,576 bytes), including whitespace and multibyte UTF-8. The checker enforces the bound as it reads. An oversized fixture exits 2 in single-file mode and gets a redacted `INVALID_FIXTURE` finding in batch mode; later batch entries are still checked. More than 64 paths gives `INVALID_BATCH_COUNT` and exits 2 without reading any fixtures. Limit failures do not include paths or values.

References:
- https://github.com/modelcontextprotocol/experimental-ext-tool-annotations/issues/10
- https://github.com/github/github-mcp-server/issues/2483
- https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/servers/tools.md

Development tooling uses MIT or Apache-2.0 licensed packages. No npm publication.
