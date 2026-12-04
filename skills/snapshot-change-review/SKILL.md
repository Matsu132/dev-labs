---
name: snapshot-change-review
description: Review a failing software snapshot before updating it. Stabilize generated inputs, distinguish requested output changes from regressions, update only an approved expectation, and record the reviewed diff.
---

# Review a snapshot change

Use when a test's saved output differs from fresh output. The saved output is evidence of previous behavior, not proof that either version is correct.

1. **Read the change first.** Locate the failing snapshot by file and test name. Preserve its old content and compare the actual output before running any update mode. Identify the issue or requirement that defines the expected behavior.
2. **Remove irrelevant variance at its source.** Use fixed time, locale, time zone, identifiers, and stable input order when those are not the behavior under test. Run twice without updating expectations and confirm the same diff. Do not mask a field when its value or order is meaningful.
3. **Decide by difference.** Accept a diff only if every changed line belongs to the stated behavior. Reject missing information or unrelated output changes; fix the implementation or fixture and rerun. If a single snapshot mixes intended and unintended changes, fix the unintended change first. If the intent is unclear, leave the expectation unchanged.
4. **Update only the approved case.** Select the exact case in the existing runner and inspect the resulting file diff; ensure unrelated snapshots are untouched. Do not use bulk update mode. Rerun both the selected case and affected suite in normal mode.
5. **Leave evidence.** Record file/test name, requirement, before and after, decision and rationale, pinned inputs, and verification results. Prefer direct assertions for invariants a reader should not have to infer from a snapshot.

See the [offline example](example.md) for one acceptable difference and one regression.
