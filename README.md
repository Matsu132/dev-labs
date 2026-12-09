# dev-labs

[日本語](README.ja.md)

A collection of independent TypeScript MCP and developer-tool OSS projects.

[Browse the dev-labs catalog ↗](https://matsu132.github.io/dev-labs/). Choose a tool for a saved MCP catalog, a recorded tool result, or before/after state fixtures.

## Packages

- [mcp-elicitation-trace-check](packages/mcp-elicitation-trace-check/README.md) — validate saved MCP elicitation form responses and URL completion traces offline.
- [mcp-subscription-contract-check](packages/mcp-subscription-contract-check/README.md) — compare subscription requests and grants offline. The default, strict and basic trace modes distinguish file-read errors from invalid JSON.

- [mcp-resource-route-check](packages/mcp-resource-route-check/README.md) — offline resource route overlap checker.
- [mcp-annotation-behavior-check](packages/mcp-annotation-behavior-check/README.md) — offline behavioral annotation checker.

- [mcp-result-contract-check](packages/mcp-result-contract-check/README.md) — offline MCP result contract checker.

- [mcp-catalog-lint](packages/mcp-catalog-lint/README.md) — offline MCP catalog snapshot linter.
- [codegraph-viewer](packages/codegraph-viewer/README.md) — offline interactive TypeScript/JavaScript file dependency graph.
- [mcp-origin-policy-check](packages/mcp-origin-policy-check/README.md) — offline checks for proposed Host/Origin policies using synthetic fixtures.
- [mcp-pagination-guard](packages/mcp-pagination-guard/README.md) — bounded MCP catalog pagination with duplicate and cursor-cycle checks.
- [mcp-tool-pin](packages/mcp-tool-pin/README.md) — detect changes to previously approved MCP tool declarations.
- [agent-skill-lint](packages/agent-skill-lint/README.md) — offline lint for Agent Skill folders against the open specification.
- [mcpb-localization-parity-check](packages/mcpb-localization-parity-check/README.md) — compare saved MCP bundle translations against the base manifest.
- [webmcp-declarative-metadata-check](packages/webmcp-declarative-metadata-check/README.md) — check saved WebMCP form metadata for missing input descriptions.
- [mcp-apps-ui-metadata-parity-check](packages/mcp-apps-ui-metadata-parity-check/README.md) — compare saved MCP Apps UI metadata before and after migration.

Packages have their own setup and test instructions. Follow the package README to see whether it uses the root workspace or is set up independently. No npm publication is performed automatically.

## Agent skills

- [Network security review](skills/network-security-review/SKILL.md) — a review checklist for unexpected external communication and information disclosure in MCP servers, skills and plugins.
- [API rename dry run](skills/dry-run-api-rename/SKILL.md) — preview an API rename before applying it in small, tested steps.
- [API deprecation and sunset](skills/api-deprecation-sunset/SKILL.md) — explain deprecation, planned removal and migration separately.

See the [full skill index](skills/README.md) to choose a debugging runbook or an MCP verification or migration guide.

## Saved examples

- [MCP Apps text fallback](docs/mcp-apps-text-fallback/README.md) — follow a saved example that remains usable without the UI extension.

## Choose a local MCP server

All three run over local stdio on the Node.js 26.x version pinned in [`.nvmrc`](.nvmrc). They are separate entry points, not different names for the same server.

| Server | Use it for | First tool to look for | Existing local stdio setup |
| --- | --- | --- | --- |
| Codegraph MCP | Explore static dependencies in a trusted local checkout you choose at startup. | `graph_overview` | [Codegraph setup](packages/codegraph-viewer/README.md#codegraph-mcp-for-ai-coding-agents): install and build from the Codegraph package folder, then launch `dist/mcp.js` with the project directory. |
| Catalog Lint | Check one saved MCP catalog for duplicate names and basic schema problems. | `lint_catalog` | [Catalog Lint local setup](docs/catalog-lint-local-stdio.md): build the root workspace package, then launch its local `dist/mcp.js`, or use the Codex shortcut below. |
| dev-labs Offline MCP | Use eight offline checkers through one server with saved synthetic JSON. It does not scan project directories. | `check_result` | [Offline MCP setup](packages/dev-labs-offline-mcp/README.md): install the root lockfile dependencies, build the Offline MCP package, then launch `packages/dev-labs-offline-mcp/bin/mcp.mjs` from the checkout. |

The setup examples use the local configuration names `codegraph`, `dev-labs-catalog-lint` (or `mcp-catalog-lint` in Codex below), and `dev-labs`, respectively. These names are client labels, not tool names. Use the listed tool to confirm which server is running.

## Use Catalog Lint from Codex

This shortcut registers **Catalog Lint only**. It does not start Codegraph MCP or the eight-checker Offline MCP. With Git and the pinned Node.js version installed, register it directly from GitHub:

```sh
codex mcp add mcp-catalog-lint -- npm exec --yes --package=git+https://github.com/Matsu132/dev-labs.git#main -- mcp-catalog-lint
```

npm fetches, builds, and caches the package, then Codex starts it locally over stdio. See the [package README](packages/mcp-catalog-lint/README.md#codex) for desktop setup and tool inputs.
