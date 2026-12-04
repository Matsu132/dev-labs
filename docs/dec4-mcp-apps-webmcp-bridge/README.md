# Compare saved View and WebMCP tool names without calling tools

The [ext-apps v2.1.0 release notes](https://github.com/modelcontextprotocol/ext-apps/releases/tag/v2.1.0) describe a bidirectional bridge between the View's registered tools and the browser's `document.modelContext`, when the context is available and the bridge is enabled.

The fixture labels names by their known registration origin. It checks that declared synthetic source names are present in the opposite saved list. Additional names in either list do not cause a mismatch. `context-unknown`, `context-unavailable`, `bridge-disabled`, and `observation-missing` are not passes or failures of a bridge that was actually observed. An empty, present list is different from a missing snapshot.

The exercise compares names only. It never registers or executes a tool, launches a browser or SDK, uses the network, or infers that an unobserved tool cannot be called.

```sh
node --test docs/dec4-mcp-apps-webmcp-bridge/check.test.mjs
```
