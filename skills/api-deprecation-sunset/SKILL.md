---
name: api-deprecation-sunset
description: Draft or review an owned HTTP API lifecycle notice that distinguishes deprecation from planned unavailability. Capture scope, replacement, dates, and unknowns against RFC 9745 and RFC 8594 without deploying or sending notices.
---

# Distinguish deprecation from sunset

1. **Record confirmed facts.** Capture the affected resource or explicitly documented wider scope, the approved effective deprecation instant, replacement and migration guidance, and whether a sunset date has been approved. Do not infer an API-wide change from one response or invent replacement commitments.
2. **Separate effects.** The [RFC 9745 Deprecation field](https://www.rfc-editor.org/rfc/rfc9745.html#section-2) uses a Structured Field Date written as `@` followed by integer Unix seconds. It signals deprecation, not a change to resource behavior by itself. The [RFC 8594 Sunset field](https://www.rfc-editor.org/rfc/rfc8594.html#section-3) uses an HTTP-date and signals expected unavailability, not a guarantee of exact future behavior. Do not use it as a cache setting.
3. **Check scope and order.** Interpret both dates as instants in UTC when comparing. When supplied together, Sunset must not precede Deprecation. Treat missing or conflicting evidence as a blocker to a dated statement. A deprecation documentation link may describe replacement and scope.
4. **Draft the notice.** Give the scope, deprecation date, alternative, migration step, and separate sunset status. When the date is unknown, say “Sunset not scheduled” only if that fact is confirmed; otherwise say “Sunset date not confirmed.” Omit the Sunset header example in either case rather than using a placeholder as a real timestamp.
5. **Validate locally.** Check that header formats and the prose describe the same instants, scope, and migration path. Produce a draft only: do not deploy, contact users, or send the notice.

See the [synthetic notices](examples.md) for dated and unknown cases.
