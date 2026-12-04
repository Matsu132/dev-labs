# dev-labs

[日本語](README.ja.md)

A collection of independent TypeScript MCP and developer-tool OSS projects.

[Browse the dev-labs catalog ↗](https://matsu132.github.io/dev-labs/). Choose a tool for a saved MCP catalog, a recorded tool result, or before/after state fixtures.

## Packages

- [mcp-subscription-contract-check](packages/mcp-subscription-contract-check/README.md) — offline subscription grant checker.

- [mcp-resource-route-check](packages/mcp-resource-route-check/README.md) — offline resource route overlap checker.
- [mcp-annotation-behavior-check](packages/mcp-annotation-behavior-check/README.md) — offline behavioral annotation checker.

- [mcp-result-contract-check](packages/mcp-result-contract-check/README.md) — offline MCP result contract checker.

- [mcp-catalog-lint](packages/mcp-catalog-lint/README.md) — offline MCP catalog snapshot linter.
- [codegraph-viewer](packages/codegraph-viewer/README.md) — offline interactive TypeScript/JavaScript file dependency graph.
- [mcp-origin-policy-check](packages/mcp-origin-policy-check/README.md) — offline checks for proposed Host/Origin policies using synthetic fixtures.
- [mcp-pagination-guard](packages/mcp-pagination-guard/README.md) — bounded MCP catalog pagination with duplicate and cursor-cycle checks.
- [mcp-tool-pin](packages/mcp-tool-pin/README.md) — detect changes to previously approved MCP tool declarations.
- [agent-skill-lint](packages/agent-skill-lint/README.md) — offline lint for Agent Skill folders against the open specification.

Packages have their own setup and test instructions. Follow the package README to see whether it uses the root workspace or is set up independently. No npm publication is performed automatically.

## Agent skills

- [Network security review](skills/network-security-review/SKILL.md) — a review checklist for unexpected external communication and information disclosure in MCP servers, skills and plugins.

See the [full skill index](skills/README.md) to choose a debugging runbook or an MCP verification or migration guide.

## Use from Codex

With Git and Node.js 26 LTS installed (26.14.0 or later in the 26.x line; see `.nvmrc`), register the MCP server directly from GitHub:

```sh
codex mcp add mcp-catalog-lint -- npm exec --yes --package=git+https://github.com/Matsu132/dev-labs.git#main -- mcp-catalog-lint
```

npm fetches, builds, and caches the package, then Codex starts it locally over stdio. See the [package README](packages/mcp-catalog-lint/README.md#codex) for desktop setup and tool inputs.
