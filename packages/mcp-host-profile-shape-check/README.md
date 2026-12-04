# MCP host profile shape check

Compare keys in an explicitly authored **synthetic inventory**, not a live configuration or a migration. Covers the editor-managed `servers` and native portable Copilot `mcpServers` profiles in [VS Code's MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) (checked 2026-12-04). This is not GitHub Copilot cloud-agent configuration, automatic migration, forwarding, or full host compatibility.

```sh
node packages/mcp-host-profile-shape-check/check.mjs packages/mcp-host-profile-shape-check/fixtures/sample.json
node --test packages/mcp-host-profile-shape-check/test/check.test.mjs
```

Supply schema version 1, distinct source and target (`vscode-editor`, `copilot-portable`), inventory `rootKeys`, and unnamed `entries` containing only normalized `transport` (stdio/http/sse) and `fieldKeys`. These arrays contain identifier-shaped key names, not values or raw settings. Including both roots means the synthetic inventory records both root labels, not that either host can accept a real file with both roots. See the fixture for a typical root mismatch. The common field checks are limited to documented keys and basic transport applicability; environment, headers and working-directory field presence requires manual review rather than claiming portability. Per-server editor sandbox fields are scoped to stdio; on HTTP or SSE these saved keys are unsupported rather than editor-only. Nested editor OAuth is editor-specific; portable-only fields and unrecognized/invalid-for-transport fields are reported as unsupported in the tested shape, not converted or inferred. Field support does not imply valid values, authentication, path resolution, usable transport, or registration. No values, tokens, URLs, commands, tool names, environment expansion, external requests or host access.

Limits: 128 KiB strict UTF-8, 128 entries, 16 root and 32 field keys each. Reports count supported keys and emit non-support findings as codes and zero-based ordinals only. Exit 0 clean; 1 findings; 2 invalid input.
