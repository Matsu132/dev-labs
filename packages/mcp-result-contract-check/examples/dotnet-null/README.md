# Replay the nullable field behavior corrected in C# MCP SDK v2.4.1

The [C# MCP SDK v2.4.1 release](https://github.com/modelcontextprotocol/csharp-sdk/releases/tag/v2.4.1) describes a serialization fix: the default options now preserve null members that could previously be omitted even when the output schema required them. This example compares members inside a present `structuredContent` object, not a null or missing `structuredContent` object.

From `packages/mcp-result-contract-check` after building the existing TypeScript CLI:

| Result file | Schema file | Exit | Reason |
| --- | --- | --- | --- |
| `omitted.json` | `schema.json` | 1 | The member is required, even if it may contain null |
| `nullable.json` | `schema.json` | 0 | The required member is present as null; the optional member is absent |
| `value.json` | `schema.json` | 0 | The required member is present as a string |
| `nullable.json` | `schema-nonnullable.json` | 1 | Required presence does not make null a valid type |

```sh
node dist/src/cli.js --expect-outcome success --redact-paths examples/dotnet-null/schema.json examples/dotnet-null/nullable.json
```

Each file is a synthetic wire-shaped example, not a recording or a test of the .NET SDK itself. No .NET installation, live MCP server, or network is required to replay it with an already-built checker.
