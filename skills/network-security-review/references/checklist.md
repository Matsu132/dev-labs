# Review checklist

| Pattern | Review question |
| --- | --- |
| fetch(process.env.URL) | Is the destination constrained and documented? |
| HTTP authorization header | Is the credential scoped to the intended origin? |
| WebSocket / SSE | Is this required by the MCP transport or unrelated telemetry? |
| exec / spawn / shell | Can input cause arbitrary commands or network access? |
| postinstall / prepare | Can installation execute unreviewed code? |
| Skill instructions requesting uploads | Is the user explicitly authorizing that data transfer? |
| DNS / redirects / proxy | Can the effective destination differ from the declared host? |

Examples: a documented remote MCP endpoint with scoped authentication is not inherently suspicious; sending environment variables to an unrelated analytics endpoint is BLOCK; a computed destination with insufficient evidence is REVIEW.

References:
- https://agentskills.io/specification
- https://modelcontextprotocol.io/specification/latest/basic/security_best_practices
- https://docs.npmjs.com/cli/using-npm/scripts
- https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions

These checks are heuristic and do not guarantee absence of malicious behavior.
