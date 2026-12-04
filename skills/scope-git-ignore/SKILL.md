---
name: scope-git-ignore
description: Plan narrow Git ignore rules for an owned repository. Distinguish generated untracked output, deliberately shareable samples, and already tracked files without deleting files or rewriting history.
---

# Scope Git ignore rules

1. **Classify paths.** Separate reproducible output from source or shareable samples. Check whether each path is already in the index with `git ls-files -- <path>`; a name that looks generated can still be tracked intentionally.
2. **Choose the scope.** Use the repository's `.gitignore` for shared rules and keep patterns as narrow as possible. A later matching exception can re-include a file only if the parent directory remains eligible for traversal. Avoid excluding a whole directory when you need to keep one named example inside it.
3. **Inspect the effective match.** Read `git check-ignore -v -- <path>` for the pattern and source when diagnosing untracked paths. A verbose line containing a negated rule is an exception, not evidence that the file is ignored; verify the effective ignored status with `git check-ignore -q -- <path>`. Tracked paths are normally not displayed; use `--no-index` to inspect what the ignore rule would do if the path were untracked, and `git ls-files` to confirm what is currently tracked.
4. **Keep tracking decisions separate.** A new ignore rule leaves already tracked files in the index. Report them explicitly and do not remove files, untrack content, or rewrite history in this runbook. Propose a separate decision if tracking should change.
5. Return the proposed narrow pattern and a table of generated, shared, and previously tracked paths with match evidence. Use an isolated synthetic repository for any demonstration.

See [the toy output directory](example.md) and the [official gitignore documentation](https://git-scm.com/docs/gitignore).
