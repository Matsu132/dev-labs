# Saved agent instruction graph check

`node index.mjs fixture.json` with Node 26.14.0 or later within 26.x. Only this explicitly supplied regular JSON file is read. No repository discovery, imports from disk, rendering, or interpretation of instruction content.

Fixture shape: `{"files":[{"path":"CLAUDE.md","content":"@docs/note.md"},{"path":"docs/note.md","content":"Synthetic text"}]}`. Use canonical repository-relative paths with slash separators and ASCII letters, digits, periods, underscores, or hyphens. No duplicates. Bounds: 512 KiB UTF-8 JSON, 64 files, 200 characters per path and 8 KiB UTF-8 per file's contents. Oversized entries are not scanned.

Starting from each `CLAUDE.md`, inspect standalone `@path` imports in provided texts, ignoring fenced examples and indented code. Normalize lexically from the importing file's directory. The check implements a deliberately narrow subset of [Claude Code's imports](https://code.claude.com/docs/en/memory#claude-md-imports), not complete Markdown or host loading semantics. Absolute, home-relative, unsupported and out-of-scope imports are unverifiable. Depth counts edges, with a maximum of five; a cycle back-edge is separately reported and omitted from depth calculation. [AGENTS.md](https://agents.md/) nested files report their closest supplied ancestor; the report makes no claim about rule precedence.

| Code | Meaning |
| --- | --- |
| IMPORT_MISSING | Relative target absent from the saved set. |
| IMPORT_UNVERIFIABLE | Outside the declared fixture contract; informational. |
| IMPORT_CYCLE | Import points into the current graph path. |
| IMPORT_DEPTH_LIMIT | The reachable import chain exceeds five edges. |
| NESTED_AGENTS_SCOPE | Ancestor instruction file also exists; informational. |
| FILE_SIZE_BUDGET | Saved instruction body exceeds 8 KiB. |

Reports return only fixed codes, declared paths and optional line numbers. Exit 0 for no errors (including notes only), 1 for a defect, and 2 for invalid fixture input. Run `node --test` for local tests.
