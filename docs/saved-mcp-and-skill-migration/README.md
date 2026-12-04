# Saved migration walkthroughs

Use the synthetic inventories in [cases.json](cases.json) to distinguish what is declared from what is observed. No SDK, server, extension, or agent is installed or run. The assertions exercise the walkthrough, not the upstream implementation.

## Ruby MCP resource registration

The [Ruby SDK 1.12.0 changes](https://github.com/modelcontextprotocol/ruby-sdk/blob/main/CHANGELOG.md#1120---2026-11-28) require the specification's mandatory members at registration. Prepare a literal inventory from your own code: a resource needs a name and a uri; a template needs a name and a uriTemplate. In the fixtures, the two complete rows pass the presence check, the resource without a name reports name missing, and the template with a literal uri but no uriTemplate reports uriTemplate missing. A previously saved resources/list response isn't evidence that registration works after an SDK upgrade. This is not a complete MCP schema validator.

## Multi-process subscription observations

[Ruby SDK 1.13.0](https://github.com/modelcontextprotocol/ruby-sdk/blob/main/CHANGELOG.md#1130---2026-12-04) can deliver changes across processes using a subscription bus. First record the expected recipient streams for a synthetic change. Compare that list with both processes' observation rows using the change ID and stream ID. The sample shows stream A receiving the change, B not observed, and C outside the declared recipient set. An observation for another change does not count; an absent row may mean an incomplete capture and does not prove delivery failed. Do not derive subscription authorization, retries or delivery guarantees from this inventory.

## VS Code forked Skill context

The [VS Code reference](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference#run-a-skill-in-a-forked-context) documents the experimental frontmatter field context: fork and the github.copilot.chat.skillTool.enabled setting. Keep two fields in your review: requested mode and observed execution. The three fixtures show the default request, an explicit fork with the setting unrecorded, and an explicit fork with a saved true setting. Even in the last case execution remains unobserved; a saved setting is not proof that a particular installation ran a subagent or provides isolation. No settings are modified.

Run the synthetic assertions: `node --test docs/saved-mcp-and-skill-migration/cases.test.mjs`.
