# Agent skills

Agent workflows, separate from packages. Install or reference an individual skill directory according to your agent's skill discovery rules. The index helps you choose a workflow; it does not install or run anything.

## Debugging

- [bug-hunting-technique-selector](bug-hunting-technique-selector/SKILL.md): start here when you have a symptom but are unsure how to investigate it.
- [bug-hunting-runbook](bug-hunting-runbook/SKILL.md): reproduce an ordinary bug, narrow the cause, and verify the fix.
- [diagnostic-instrumentation-runbook](diagnostic-instrumentation-runbook/SKILL.md): add and remove small local probes when tests cannot distinguish possible causes.
- [flaky-bug-hunting-runbook](flaky-bug-hunting-runbook/SKILL.md): capture intermittent failures and plan repeatable verification.
- [memory-concurrency-bug-runbook](memory-concurrency-bug-runbook/SKILL.md): investigate memory growth or concurrency failures in owned software.
- [performance-regression-runbook](performance-regression-runbook/SKILL.md): measure a slowdown against a baseline, narrow the regression, and verify the improvement.

## MCP verification and migration

- [mcp-server-verification](mcp-server-verification/SKILL.md): check saved MCP declarations, results, or behavior fixtures without connecting to a server.
- [mcp-spec-migration-runbook](mcp-spec-migration-runbook/SKILL.md): verify saved fixtures when migrating to the 2026-07-28 MCP revision.
- [network-security-review](network-security-review/SKILL.md): review MCP servers, skills, plugins, and related changes for unintended network use or disclosure.

The security review is a review procedure, not a network firewall or automatic CI gate.

## Delivery and language migration

- [fde-delivery](fde-delivery/SKILL.md): take a dev-labs change from discovery through design, QA, and review.
- [rust-migration-runbook](rust-migration-runbook/SKILL.md): plan and verify an incremental migration to Rust.
