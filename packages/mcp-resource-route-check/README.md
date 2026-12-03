# MCP Resource Route Check

Offline CI developer tool detecting overlapping resource templates and ambiguous or unmatched sample URIs. The MCP TypeScript SDK checks registered templates in sequence; overlapping routes can make selection order-dependent. Unlike Inspector's URI expansion, this checks pairs of routes without executing a server.

Deliberately restricted subset: lowercase scheme and literal lowercase host, optional slash-separated nonempty ASCII unreserved segments, whole-segment simple variables with unique names. No query, fragment, percent encoding, ports, optional or exploded expressions, or URI normalization. Unsupported input fails closed. This is not an RFC 6570 validator or a security boundary. Static resources and SDK-specific matching are not modeled. Reports use zero-based indexes, not URI values.

## Quick start / 日本語導入
Node.js 26 LTSを推奨します（最小対応バージョンは22）。テンプレートとサンプルURIをJSONに記録し、以下を実行します。
```sh
cd packages/mcp-resource-route-check
npm install --ignore-scripts --workspaces=false
npm run build
npm run check -- examples/routes.json
```
Exit codes: 0 clean, 1 overlap or sample mismatch, 2 invalid/unsupported fixture. Limits: 200 templates, 1000 samples, 2048 characters per URI. No runtime dependencies.

## Interpret a check report

The indexes are zero-based: `sample` points into `samples` and `routes` points into `templates` in the same fixture. Keep the fixture next to the report so reviewers can locate an entry without putting actual URIs into CI comments.

| Code | Meaning | Next step |
| --- | --- | --- |
| `OVERLAPPING_TEMPLATES` | Two templates can match the same resource, even if no sample does. | Check both template indexes and make their literal segments distinct. |
| `AMBIGUOUS_SAMPLE` | The sample matches more than one template. | Review the listed templates; changing route order does not resolve the overlap. |
| `UNMATCHED_SAMPLE` | No template matches the sample. | Check the sample against the intended template, including scheme, host, and segment count. |
| `UNEXPECTED_SAMPLE_ROUTE` | A unique route matched, but not the expected one. | Compare `expectedRoute` and `actualRoute` (indexes into `templates`). |
| `INVALID_FIXTURE` | The input shape, a URI, or a budget is unsupported. | Check the supported URI subset and fixture limits before changing routes. |

[The bundled fixture](examples/routes.json) has a sample for the first template only. A clean check means every supplied sample matched exactly one template and there was no template overlap; it does not mean every template had a sample.

### Optional sample coverage

Set `"requireCoverage": true` in the fixture to require at least one unambiguous sample for every template. A missing sample produces `UNCOVERED_TEMPLATE`; its `routes` field contains the zero-based index of the uncovered template. An ambiguous sample or one that fails its optional expected-route assertion does not count toward coverage. The CLI exits 1 when it finds uncovered templates. Without this option, existing fixtures behave as before.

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

References:
- https://github.com/modelcontextprotocol/typescript-sdk/blob/main/packages/server/src/server/mcp.ts
- https://github.com/modelcontextprotocol/typescript-sdk/issues/677
- https://github.com/modelcontextprotocol/inspector/blob/main/core/mcp/uriTemplate.ts

Development dependencies use permissive MIT/Apache-2.0 licenses. No npm publication.

## Compiler and lint versions

`npm run build` and `npm run typecheck` use TypeScript 7 through the `typescript-build` npm alias. The regular `typescript` dependency stays on the 6.0 line only for the `typescript-eslint` parser, which does not support 7 yet. The split avoids overriding the parser's peer requirements. Use the npm scripts rather than invoking an unqualified `tsc`.
