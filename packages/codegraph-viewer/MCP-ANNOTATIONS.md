# Codegraph MCP tool annotations

The server operates on an explicitly selected local source root. It does not write source files or contact external services. The [MCP ToolAnnotations schema](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/schema/2026-07-28/schema.json) describes hints, not behavioral guarantees or authorization controls. An untrusted server's annotations should not be used to make tool-use decisions.

| Tools | readOnlyHint | destructiveHint | idempotentHint | openWorldHint |
| --- | --- | --- | --- | --- |
| `graph_overview`, `graph_search`, `graph_inspect`, `graph_context`, `graph_diagnostics` | true | omitted | omitted | false |
| `graph_refresh` | false | true | false | false |

The five query tools read the current in-memory snapshot, so the destructive and idempotent hints do not apply. Refresh replaces the snapshot on success, can remove old index entries, and records a new indexing timestamp; repeated calls are not promised to have no further effect. Its destructive hint describes replacing internal state, not editing or deleting project files. If the scan fails, the server retains the old snapshot. All six tools operate on the configured local project rather than arbitrary external entities.
