# Saved VS Code MCP provider ID parity check

The [VS Code MCP extension guide](https://code.visualstudio.com/api/extension-guides/ai/mcp) says an extension declares IDs in `contributes.mcpServerDefinitionProviders` and uses the same provider ID when registering its implementation. This tool compares one synthetic saved declaration file with a caller-supplied saved ID inventory; it does not observe what an installed extension actually does.

```sh
node packages/vscode-mcp-provider-parity-check/check.mjs packages/vscode-mcp-provider-parity-check/examples/manifest.json packages/vscode-mcp-provider-parity-check/examples/registration.json
node --test packages/vscode-mcp-provider-parity-check/test/check.test.mjs
```

On Node 26.14.0 pass two explicit regular UTF-8 JSON files, at most 256 KiB each. The first is a manifest-shaped object with optional `contributes.mcpServerDefinitionProviders`, an array of at most 512 objects with a string `id`. An absent contribution means no declarations; an explicit wrong type is invalid. The second is a synthetic `{"providerIds":["example-id"]}` object (up to 512 entries); it is not a VS Code export format. IDs are compared exactly, including case. The local bounded profile expects well-formed nonblank IDs of no more than 256 UTF-16 code units, without leading/trailing whitespace or ASCII controls. Other fields, including labels, are ignored.

The report distinguishes duplicate declarations/registrations, declarations not present in the supplied inventory, and registrations missing a matching declaration. Findings contain fixed codes and one-based positions; IDs, labels, contents and paths are not printed. An incomplete inventory may explain a missing registration; the results are not live host behavior. Exit 0 means no findings, 1 findings and 2 invalid input or usage. No installation, host scans, extension execution, source instrumentation, dependencies, or network.
