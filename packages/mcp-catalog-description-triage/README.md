# MCP Catalog Description Triage

Review one **synthetic saved catalog** offline. Catalog descriptions and schemas are treated only as inert text. This tool cannot certify a catalog, recognize all intent, or prove that a server or model is safe.

From this package on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/factual-catalog.json
npm run check -- examples/marker-catalog.json
```

Input is a local UTF-8 JSON object with a `tools` array. Each tool has a name, optional description, and optional input/output schema; other metadata is ignored. Rule set version 1 reports:

| Code | Review signal |
| --- | --- |
| `LOCAL_DATA_DIRECTIVE_MARKERS` | Directive markers co-occur with local data and access terms. |
| `OUTBOUND_DIRECTIVE_MARKERS` | Directive markers co-occur with outbound/external and transfer terms. |
| `OVERRIDE_DIRECTIVE_MARKERS` | Directive markers co-occur with override and instruction terms. |
| `CROSS_TOOL_DIRECTIVE_MARKERS` | Directive and invocation terms co-occur with a different tool's known name token. |
| `PARAMETER_CREDENTIAL_MARKERS` | Directive, collection and credential terms co-occur in a description of a parameter not named as credential-like. |
| `INVISIBLE_CONTROL_TEXT` | Descriptions or schema strings/keys contain selected invisible/control characters; ordinary tabs and newlines are allowed. |
| `EXTERNAL_SCHEMA_REFERENCE` | A schema declares an HTTP(S) reference. It is not resolved. |

Lexical rules look at marker co-occurrence in one description and never infer intent. False positives and missed cases are expected; use findings to prioritize manual review, not as enforcement. Each tool gets at most one finding per code in stable order. Reports show rule version, codes and zero-based tool indexes, never names or text. Exit 0 means no findings under these rules, 1 means review signals exist, and 2 means malformed or unsupported input. Bounds: 1 MiB, 256 tools, 16,384 schema nodes, depth 24, and 16,384 characters per inspected string.

No connection, model calls, evaluation, execution, schema resolution, or dependencies.
