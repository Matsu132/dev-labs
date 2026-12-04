---
name: adr-lifecycle
description: Write or supersede a Markdown architecture decision record for an owned software design choice. Capture context, alternatives, decision criteria, trade-offs, measurable revisit triggers, and reciprocal links when the decision changes.
---

# Architecture decision record lifecycle

Use an architecture decision record (ADR) for a durable design choice with real alternatives or trade-offs. Do not use an ADR to imply that a proposal has been approved or implemented.

1. **Find current context.** Check the repository's ADR naming and status conventions. Identify active decisions, constraints, and the narrow question this record answers. Leave unresolved facts explicit.
2. **Propose a choice.** Mark it proposed. Describe the problem, options (including retaining the status quo if viable), and decision criteria. Explain the benefits and disadvantages of the recommendation and the conditions under which another option wins. Treat estimates as estimates.
3. **Record acceptance and revisit triggers.** Mark accepted only when the decision owner agrees. Keep actual status and evidence separate from intent. Record what to measure, the threshold or event, and when or by whom to re-evaluate. If declined, follow the repository convention and retain the rationale.
4. **Supersede rather than rewrite.** While a successor is proposed, the accepted record stays current. On acceptance, mark the prior record superseded and link forward to the successor. In the successor, link back, state what changed and what remains true. Preserve the earlier rationale. If the change is partial, spell out the unaffected scope.
5. **Verify the handoff.** Open both local links, confirm the status transition meets the approval evidence, and summarize the active choice, downside, and next review trigger. If a decision is accepted but not implemented, say so explicitly.

See [ADR 001](examples/001-inline-index.md) and [ADR 002](examples/002-split-index.md) for a completed transition using synthetic data. The structure is informed by [Markdown Architectural Decision Records](https://adr.github.io/madr/).
