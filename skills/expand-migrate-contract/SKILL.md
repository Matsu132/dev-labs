---
name: expand-migrate-contract
description: Plan and rehearse a compatible record-format change in an owned project using expand, migrate, and contract stages. Make mixed-version support explicit, verify a rerunnable backfill, and define removal and rollback gates using local synthetic data.
---

# Expand, migrate, contract

Use when new and old readers or writers may overlap. Work from the repository's declared formats and lifecycle. This runbook rehearses a local change; it does not authorize production changes or database access.

1. **Expand.** Introduce the new field without removing the old one. Name the authoritative field at each stage and decide how readers handle absent or disagreeing fields. Test old and new readers against old-only, transitional, and new-only records. Validate which old readers tolerate extra fields before assuming dual representation is compatible.
2. **Control writers.** During mixed writes, keep a defined source of truth or arrange a coordinated handoff. A legacy writer may update only the old field and leave a stale new field. A reader preferring the new field cannot safely go live until that ambiguity is resolved. Specify how the compatibility window ends.
3. **Migrate.** Rehearse a deterministic, rerunnable backfill against synthetic records. Preserve unrelated fields, avoid silently resolving conflicts, and count eligible, migrated, and rejected records. Run twice; check the second pass and include samples for partial and contradictory data.
4. **Gate contraction.** Require a complete inventory, no unresolved conflicts, new readers and writers in service with legacy consumers retired, and an explicit recovery decision. Observe readiness before stopping old writes or removing fields. Stop on unexpected counts or unknown consumers.
5. **Record recovery.** Before contraction, document which older readers can still resume and how writes made during the transition are preserved. Once new-only writes begin or old fields are removed, an old binary alone is not rollback. Document a tested reverse conversion or restore plan and limitations; irreversible changes need separate approval.

See the [local example](example.md). The phased pattern is informed by [Prisma's expand-and-contract guide](https://www.prisma.io/docs/guides/database/data-migration); the example has no database or service.
