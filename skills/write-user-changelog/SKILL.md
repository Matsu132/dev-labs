---
name: write-user-changelog
description: Turn confirmed changes in an owned project into a concise user-facing changelog. Group observable impact, omit internal-only work, and prepare an Unreleased draft or a versioned entry without publishing.
---

# Write a changelog for users

1. Choose the comparison range from the last release and identify what actually changed. Check merged behavior or approved delivery scope; a branch, proposal, or commit title alone is not proof that a change will ship. Keep uncertain items in a separate working note pending confirmation.
2. Rewrite each included change from the reader's point of view. Name what is different, who is affected, and any action they now need. Omit refactors, tests, and internal work that do not affect the stated audience; keep maintainer-facing notes separately if needed.
3. Group confirmed notable changes using the project's established categories. Common categories include Added, Changed, Deprecated, Removed, Fixed, and Security; include only categories with entries. Merge duplicates that describe the same impact. Confirm every claim against reviewed changes and omit incidental implementation detail.
4. Keep confirmed but not released items under Unreleased. When maintainers supply a version, date, and confirmed scope, prepare the versioned heading and move only that scope; keep unrelated entries under Unreleased. Use an unambiguous date such as YYYY-MM-DD and the repository's existing heading and comparison-link style.
5. Deliver the draft with an inclusion/exclusion record and unresolved notes. This runbook assumes version and release decisions are made separately, and it does not tag, publish, or post anything.

See the [five-change worked example](example.md) and [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
