# Offline MCP tool call check

Validate two local synthetic UTF-8 JSON files of up to 256 KiB each. The catalog is the repository's normalized Catalog Lint form, `{"tools":[{"name":"…","inputSchema":{"type":"object"}}]}`. The second file is an array of saved `tools/call` params: `[{"name":"…","arguments":{}}]`. Supply an explicit empty object for calls without arguments. The checker does not open a connection, invoke a tool, resolve a schema, or process a full transcript.

    node packages/mcp-tool-call-check/cli.mjs packages/mcp-tool-call-check/examples/catalog.json packages/mcp-tool-call-check/examples/valid.json

Supported schema keywords: `type` (single JSON type or union, including integer), `required`, `properties`, boolean `additionalProperties`, and `enum` (structural equality). Properties may contain this same subset. The top-level input schema must specify `type: "object"`. Any other keyword, unsupported keyword form (including schema-valued additional properties), or property schema more than 16 levels deep reports `UNSUPPORTED_SCHEMA`; the affected tool is not judged. Enums support up to 64 choices. Validation uses JavaScript JSON numeric precision.

Missing required keys, unknown tools, mismatched types/enums, and forbidden unknown keys are errors. Unknown supplied keys allowed by the schema are warnings at the top level or within an explicitly shaped nested object. Unknown nested keys in an unshaped object are not inspected. Warnings alone exit 0; findings of error severity exit 1; unreadable inputs or usage errors exit 2. The checker limits the tool and call arrays to 500 entries each and bounds schema and comparison work.

Output contains only stable codes, severity and logical ordinal paths by default; no argument values or file paths. For local **synthetic** fixtures, `--show-identifiers` before both filenames also shows simple tool and argument identifiers (1–80 ASCII letters/digits or `_.:-`). Only use that option if participant-generated labels are safe to disclose.

See [MCP Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) and [JSON Schema validation](https://json-schema.org/draft/2020-12/json-schema-validation).
