# Summarize cross-directory dependencies

After building Codegraph Viewer, run this separate offline command:

```sh
node dist/directory-coupling.js /path/to/project 20
```

The JSON report shows unique directed **runtime file pairs** between top-level
directory groups. Root-level files share the `.` group. Type-only edges and
imports within one group are omitted. An import and a re-export between the
same two files count once, but the reverse direction counts separately.

Rows carry `from`, `to`, and `filePairs`, ranked by descending count and then
lexically by source and destination. `total` counts group pairs, not individual
file pairs; `truncated` indicates that only the first rows are shown. The optional
limit is 1–40 (default 40). Reports above 16 KiB fail without partial JSON; use
a smaller limit. A valid report exits 0 even if it contains rows.

The existing bounded graph scan determines the groups; this command does not
infer workspaces, change the main CLI, or affect Mermaid output.
