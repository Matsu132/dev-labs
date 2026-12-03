# MCP Resource Route Check

Offline CI developer tool detecting overlapping resource templates and ambiguous or unmatched sample URIs. The MCP TypeScript SDK checks registered templates in sequence; overlapping routes can make selection order-dependent. Unlike Inspector's URI expansion, this checks pairs of routes without executing a server.

Deliberately restricted subset: lowercase scheme and literal lowercase host, optional slash-separated nonempty ASCII unreserved segments, whole-segment simple variables with unique names. No query, fragment, percent encoding, ports, optional or exploded expressions, or URI normalization. Unsupported input fails closed. This is not an RFC 6570 validator or a security boundary. The checker does not attempt general SDK-specific matching. Reports use zero-based indexes, not URI values.

## Quick start / 日本語導入
Node.js 26 LTSを使用してください。テンプレートとサンプルURIをJSONに記録し、以下を実行します。
```sh
cd packages/mcp-resource-route-check
npm install --ignore-scripts --workspaces=false
npm run build
npm run check -- examples/routes.json
```
Exit codes: 0 clean, 1 overlap, static precedence finding, or sample mismatch, 2 invalid/unsupported fixture. Limits: 200 templates, 200 static resources, 1000 samples, 2048 characters per URI. No runtime dependencies.

## Interpret a check report

The indexes are zero-based: `sample` points into `samples` and `routes` points into `templates` and `staticResource` points into `staticResources` in the same fixture. Keep the fixture next to the report so reviewers can locate an entry without putting actual URIs into CI comments.

| Code | Meaning | Next step |
| --- | --- | --- |
| `OVERLAPPING_TEMPLATES` | Two templates can match the same resource, even if no sample does. | Check both template indexes and make their literal segments distinct. |
| `AMBIGUOUS_SAMPLE` | The sample matches more than one template. | Review the listed templates; changing route order does not resolve the overlap. |
| `UNMATCHED_SAMPLE` | No template matches the sample. | Check the sample against the intended template, including scheme, host, and segment count. |
| `UNEXPECTED_SAMPLE_ROUTE` | A unique route matched, but not the expected one. | Compare `expectedRoute` and `actualRoute` (indexes into `templates`). |
| `STATIC_RESOURCE_PRECEDES_TEMPLATE` | An exact static resource also matches one or more templates. | Review the static resource and listed template indexes. |
| `SAMPLE_MATCHES_STATIC_RESOURCE` | A sample asserted a template but selects a static resource. | Use an unclaimed URI to exercise that template. |
| `UNEXPECTED_STATIC_RESOURCE` | A sample matched a different fixed URI than the asserted static resource. | Compare `expectedStaticResource` and `staticResource`. |
| `EXPECTED_STATIC_RESOURCE_MATCHED_TEMPLATE` | No exact fixed URI matched, but one or more templates did. | Compare the asserted fixed index and listed template indexes. |
| `EXPECTED_STATIC_RESOURCE_UNMATCHED` | A fixed URI was asserted but nothing matched the sample. | Check the sample against the asserted static resource. |
| `INVALID_FIXTURE` | The input shape, a URI, or a budget is unsupported. | Check the supported URI subset and fixture limits before changing routes. |

[The bundled fixture](examples/routes.json) has a sample for the first template only. In a template-only fixture without coverage enabled, a clean check does not mean every template had a sample.

### Optional static resources

Declare fixed resources in a fixture's `staticResources` array. Use at most
200 distinct literal URIs from the supported subset, without template
variables. When a static URI also matches one or more templates, the checker
reports `STATIC_RESOURCE_PRECEDES_TEMPLATE` for that static index and the
matching template indexes. Template-to-template overlap checks stay separate.

An exact static sample selects the fixed resource, even when templates match.
A string sample matching a static resource is valid, but never counts toward
template coverage. If the sample has an `expectedRoute`, this is instead
`SAMPLE_MATCHES_STATIC_RESOURCE`, with the sample, expected template, and
static resource indexes. The checker does not read the resource.

An object sample can instead assert `expectedStaticResource`, a zero-based
index into `staticResources`, for example
`{"uri":"app://host/status","expectedStaticResource":0}`. Use exactly one
assertion per object: `expectedRoute` and `expectedStaticResource` cannot
be combined. A wrong fixed target, template fallback (including ambiguous
matches), and no match produce distinct findings containing only indexes and
the code. A failed fixed-resource assertion does not count toward template
coverage. The comparison mode still uses shared string samples.

### Optional sample coverage

Set `"requireCoverage": true` in the fixture to require at least one unambiguous sample for every template. A missing sample produces `UNCOVERED_TEMPLATE`; its `routes` field contains the zero-based index of the uncovered template. A static or ambiguous sample, or one that fails its optional expected-route assertion, does not count toward coverage. The CLI exits 1 when it finds uncovered templates. Without this option, existing fixtures behave as before.

### Optional expected-route assertions

To catch a sample that still matches uniquely but is routed to the wrong template, use an object with `uri` and a zero-based `expectedRoute` in `samples`:

```json
{
  "templates": ["app://host/users/{id}", "app://host/jobs/{id}"],
  "samples": [{"uri": "app://host/users/42", "expectedRoute": 0}, "app://host/jobs/7"],
  "requireCoverage": true
}
```

The asserted route must be an integer index into the fixture's `templates`.
An out-of-range or missing index is `INVALID_FIXTURE` (exit 2). A different
unique route is `UNEXPECTED_SAMPLE_ROUTE` (exit 1) with only indexes, not URI
values. No match or multiple matches still produce the existing findings.

### Compare two definitions against the same samples

```sh
npm run check -- --compare route-comparison.json
```

Use one local JSON fixture with `before` and `after` objects (each with
`templates` and optional `staticResources`, using the same limits and syntax)
and a shared `samples` array of literal URI strings. For example:

```json
{
  "before": {"templates": ["app://host/users/{id}"]},
  "after": {"templates": ["app://host/users/me"]},
  "samples": ["app://host/users/me", "app://host/users/42"]
}
```

Only changed sample outcomes are findings: `SAMPLE_MATCH_MISSING`,
`SAMPLE_MATCH_AMBIGUOUS`, or `SAMPLE_ROUTE_CHANGED`. Each contains the sample
index and the `before`/`after` matching template indexes or exact static
resource index. No URI or template text is included. Static matches take
precedence on both sides. Template identity is the literal declaration, so
reordering it does not count as a change. An unchanged missing or ambiguous
sample is not a comparison finding; use the normal single-fixture check for
overlap, coverage, and expected-template assertions. The same exit codes
apply: 0 no changes, 1 findings, 2 invalid input. No resources are accessed.

References:
- https://github.com/modelcontextprotocol/typescript-sdk/blob/main/packages/server/src/server/mcp.ts
- https://github.com/modelcontextprotocol/typescript-sdk/issues/677
- https://github.com/modelcontextprotocol/inspector/blob/main/core/mcp/uriTemplate.ts

Development dependencies use permissive MIT/Apache-2.0 licenses. No npm publication.

## Compiler and lint versions

`npm run build` and `npm run typecheck` use TypeScript 7 through the `typescript-build` npm alias. The regular `typescript` dependency stays on the 6.0 line only for the `typescript-eslint` parser, which does not support 7 yet. The split avoids overriding the parser's peer requirements. Use the npm scripts rather than invoking an unqualified `tsc`.
