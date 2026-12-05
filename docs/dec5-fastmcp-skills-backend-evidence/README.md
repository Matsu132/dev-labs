# FastMCP: interpreting saved Skill-list evidence

[FastMCP 4.2.7](https://github.com/PrefectHQ/fastmcp/releases/tag/v4.2.7) includes [a change to proxied Skill listings](https://github.com/PrefectHQ/fastmcp/pull/6828): skip legacy negotiated versions, omit invalid individual entries while retaining valid ones, and surface invalid pages as errors. An empty capabilities object can also occur when adopting a pinned modern version, so it is not a reliable legacy marker.

This example classifies **synthetic records**, not FastMCP logs or wire messages. The collector is assumed to have recorded the negotiated version category and a definite result for each backend. Only a complete read with zero accepted and zero omitted entries confirms an empty list. A partial read ending in a page or read failure cannot establish the backend's final counts. An aggregate response cannot establish per-backend results, even if that response is empty.

| Recorded evidence | Classification |
| --- | --- |
| Explicitly skipped due to the negotiated legacy version | `legacy-skipped` |
| Complete read, no entries seen or omitted | `confirmed-empty` |
| Complete read, any individual entries omitted | `entries-omitted` |
| Complete read, valid entries with no omissions | `listed` |
| Explicit page or read failure | `listing-failed` |
| Aggregate-only, incomplete, or contradictory record | `unknown` |

Run `node --test docs/dec5-fastmcp-skills-backend-evidence/check.test.mjs` from the repository root. No network, server, credentials, or external dependency is needed. This complements [Agent Skill Discovery Parity](../../packages/agent-skill-discovery-parity/), which compares declared and discovered catalogs rather than recording why a particular backend contributed entries or not.
