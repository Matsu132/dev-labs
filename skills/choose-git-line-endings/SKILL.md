---
name: choose-git-line-endings
description: Plan Git line-ending rules for text and binary files in an owned repository. Read effective text and eol attributes by path, preserve binary bytes, and keep any authorized normalization separate from functional changes.
---

# Choose Git line-ending attributes

1. Identify representative paths and actual consumers, such as a Unix script needing LF or a legacy reader requiring CRLF. Do not infer that all files for a platform need one line ending. Mark any file that is binary or required to preserve literal bytes.
2. Propose targeted `.gitattributes` rules. `text` enables Git's end-of-line normalization for a path; the index stores LF for normalizing text files. `eol=lf` and `eol=crlf` choose the intended working-tree ending for eligible text and do not mean the same ending is stored in the index. `-text` disables end-of-line conversion; it is not a blanket setting for diff, merge, or unrelated filters.
3. Verify each representative path with `git check-attr text eol -- <path>`. Inspect nested rules or local overrides if effective values differ. This command reports policy, not the current bytes or whether older tracked content has been normalized.
4. Separate the attribute proposal from any rewrite of already tracked files. Have maintainers agree on the scope and review raw byte effects in an isolated environment before any separate normalization change. Avoid mixing line-ending churn with logic fixes, and exclude binary and exact-byte fixtures.
5. Report each selected path, the effective attributes, consumer rationale, and any remaining unverified actual bytes. Do not change global Git configuration or normalize a real repository in this runbook.

See [three synthetic paths](example.md) and the [official gitattributes documentation](https://git-scm.com/docs/gitattributes).
