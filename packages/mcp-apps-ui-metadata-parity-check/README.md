# MCP Apps UI metadata parity check

Compare saved synthetic tool catalogs before and after moving deprecated flat `_meta["ui/resourceUri"]` metadata to nested `_meta.ui.resourceUri`. This checker follows the [MCP Apps 2026-01-26 spec](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx): omitted `visibility` means both model and app, and ordering of the two audience labels does not matter.

```sh
node packages/mcp-apps-ui-metadata-parity-check/cli.mjs packages/mcp-apps-ui-metadata-parity-check/examples/before.json packages/mcp-apps-ui-metadata-parity-check/examples/after.json
```

Each input is a `{ "tools": [ ... ] }` JSON snapshot (not a JSON-RPC wrapper). Tools match by exact name, regardless of ordering. A conflict between nested and flat URI values or duplicate tool names makes the corresponding comparison unconfirmed. Equal flat and nested values are compatible for comparison, but flat metadata in the destination snapshot still produces a deprecation finding. Explicit empty visibility specifies no audiences and differs from omission. A rename of the metadata field with unchanged URI/audience is `representation-only`; migrating a changed URI or audience is flagged separately. URI comparisons are literal within the supported `ui://` string subset; they never look up the resource. Tools without UI metadata in either snapshot are not part of normal comparisons.

Inputs must be regular UTF-8 JSON files up to 256 KiB, with at most 512 tools and 64 nested levels per snapshot; symlink inputs and duplicate JSON properties are rejected. Exit **0** means parity within the inspected declaration subset; **1** means findings; **2** means invalid input. Reports use fixed codes and zero-based snapshot indexes without names, resource strings or other metadata contents. This is not a UI renderer, validation of a client's enforcement, or proof of authorization or safety; it does not connect, fetch, render, or execute tools.
