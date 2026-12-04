---
name: codeowners-review-routing
description: Draft or inspect GitHub CODEOWNERS rules for an owned repository. Trace overlapping paths to the last matching rule, distinguish owners listed together from separate rules, and identify uncovered files without assigning reviewers.
---

# Review CODEOWNERS routing

1. Identify the target repository and base branch. GitHub reads its CODEOWNERS from that branch, choosing the first file found in this order: `.github/`, repository root, then `docs/`. Do not assume an unrelated branch or a second file contributes rules.
2. List changed paths and intended ownership. For each path, list the matching patterns in file order. The last match wins; it replaces earlier matches rather than combining their owners. Match path case. To keep two owners on the same match, put both on one line. A path with no matching rule has no owner assigned by CODEOWNERS.
3. Check candidate rules for unsupported syntax. CODEOWNERS does not support negation, bracket character ranges, or escaping a leading `#` to use it as a pattern. Invalid lines can be skipped. For a real proposed change, confirm maintainers have already verified that individual owners have write access and listed teams are visible with write access.
4. Draw a path-by-path match table before proposing changes. Keep reviewer routing separate from permission, required approval, and merge policy. Owners are not automatically requested on a draft PR; a requirement for owner approval is a separate setting. Multiple owners on a line do not mean every one must approve.
5. Deliver the draft rule order and roster evidence for maintainers to confirm. Do not apply configuration, assign reviewers, send mentions, or change repository settings from this runbook.

See the [four-path synthetic example](example.md) and [GitHub CODEOWNERS documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners).
