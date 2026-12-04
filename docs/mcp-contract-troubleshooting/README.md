# Troubleshoot offline MCP contract findings

Start with the first failing layer. A catalog finding points at a declaration; a call finding points at a saved request; a result finding points at a saved response or its output schema. The code is a stable diagnostic identifier, not a description or an HTTP status. The guidance below lives separately from the CLI JSON, following the distinction between identifiers and human-readable detail described in [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html#name-members-of-a-problem-detail); this guide does not adopt its HTTP format.

| Stage | Code | Synthetic reproduction | What to fix |
| --- | --- | --- | --- |
| Catalog | `DUPLICATE_NAME` | Advertise the same `demo_label` tool twice in `tools`. | Remove the duplicate declaration, or assign a different name if it really is a different tool. Update caller fixtures if names changed. |
| Catalog | `INPUT_SCHEMA` | Give the tool an input schema whose root `type` is `string`. | Make the top-level input schema an object; put string types on individual properties. |
| Call | `UNKNOWN_TOOL` | Call `demo_typo` when the catalog only advertises `demo_label`. | Use the exact catalog name or refresh a stale catalog snapshot. Do not add a phantom declaration solely to silence the check. |
| Call | `REQUIRED_ARGUMENT` | Omit `label` from a call when the saved schema requires it. | Populate the required key in the saved caller request. Change `required` only if the documented contract is wrong. |
| Call | `ARGUMENT_TYPE` | Pass `label: 10` when `label` must be a string. | Correct the caller's argument type. Do not broaden the schema just to accept a malformed capture. |
| Result | `MISSING_STRUCTURED_CONTENT` | Save a successful result with text only for a tool whose catalog declares an output schema. | Include the declared structured output in the result. Keep the optional compatibility text in agreement with that payload. |
| Result | `SCHEMA_type` | Save `ok` as a string rather than a boolean in both structured output and fallback text. | Correct the result producer’s output type; revise the output schema only as an intentional contract change. |

Run the exact table reproductions from the repository root, with the Node version in [`.nvmrc`](../../.nvmrc):

```sh
node --test docs/mcp-contract-troubleshooting/diagnostics.test.mjs
node --test --test-name-pattern SCHEMA_type docs/mcp-contract-troubleshooting/diagnostics.test.mjs
```

Use the package setup instructions to prepare [Catalog Lint](../../packages/mcp-catalog-lint/README.md) and [Result Contract Check](../../packages/mcp-result-contract-check/README.md) if their built CLI files are absent. [Tool Call Check](../../packages/mcp-tool-call-check/README.md) requires no build. Setup may fetch existing dependencies; these diagnostic tests do not use the network or execute a tool or server. The tests run each real CLI, assert the exact finding and expected failing exit code, and verify that the corrected synthetic artifacts produce no findings.

These seven codes are a starting point, not an exhaustive list. A malformed invocation or unreadable fixture should be fixed before interpreting a contract finding. Use synthetic copies instead of sharing private captured values.
