# Choose the right offline MCP check

Start with the evidence you have. These checks are complementary: a valid catalog does not prove that a response matches its schema or that the server behaves as declared.

| Question | Evidence to collect | Check |
| --- | --- | --- |
| Is the advertised catalog well-formed? | A saved JSON object with `tools`, `resources`, and/or `prompts` arrays | [Catalog lint](../packages/mcp-catalog-lint/README.md) |
| Does a recorded successful tool response match the expected output? | A saved tool result and its output JSON Schema | [Result contract check](../packages/mcp-result-contract-check/README.md) |
| Do observed state changes match the tool's annotations? | Complete resource snapshots before, after, and after repeating the same call | [Annotation behavior check](../packages/mcp-annotation-behavior-check/README.md) |

## Try the bundled examples

Use the setup instructions in each package README; not all packages use the root npm workspace. The sample inputs are synthetic.

1. **Catalog:** [catalog.json](../packages/mcp-catalog-lint/examples/catalog.json) advertises one tool and one resource. Expect no findings. Copy it and duplicate the tool entry to see a duplicate-name finding.
2. **Response:** [schema.json](../packages/mcp-result-contract-check/examples/schema.json) requires a boolean `ok`; [result.json](../packages/mcp-result-contract-check/examples/result.json) supplies it. Expect no errors. Copy the result and replace the boolean with a string in both the structured output and the corresponding JSON text block to isolate the schema violation.
3. **Behavior:** [additive.json](../packages/mcp-annotation-behavior-check/examples/additive.json) adds a resource, preserves existing values, and leaves state unchanged on repeat. Expect no errors. Copy it and change an existing resource in `after` to exercise the non-destructive-write check.

For a change that affects all three layers, run the checks in that order. Keep filenames or fixture IDs alongside the report so someone else can reproduce it. Use synthetic or redacted fixtures, not credentials, production payloads, or customer snapshots.

The checks themselves do not connect to a live MCP server or execute its tools. They do not prove connectivity, authorization, or behavior on untested inputs. Run a separate live smoke test against an authorized test server if those are part of your acceptance criteria.
