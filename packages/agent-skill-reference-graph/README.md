# Agent Skill reference graph

Check progressive disclosure in the Markdown linked from a saved local skill, following the [Agent Skills file reference guidance](https://agentskills.io/specification#file-references). This diagnostic complements the existing entry-point linter; it does not validate frontmatter or report missing, escaping, or symlink links from `SKILL.md` itself.

```sh
npm test
node src/cli.mjs examples/clean
```

The CLI starts at `SKILL.md` and reads only reachable regular `.md` or `.markdown` files. It accepts single-line inline Markdown links with ordinary or angle-bracket destinations and optional quoted titles. Empty inline link labels are valid. It ignores links in single-line code spans, fenced code (also in blockquotes) and indented code, image links, external URLs, and same-document anchors. Escaped opening brackets and escaped opening backticks are literal. Destinations decode backslash-escaped ASCII punctuation, numeric character references, and a documented small set of named references once before URL classification; unsupported named references stay literal. The named set covers amp, quot, apos, lt, gt, nbsp, copy, reg, ndash, mdash, colon, sol, bsol, num, quest, percnt, period, lpar, rpar, lowbar, Tab and NewLine (with AMP/QUOT/LT/GT aliases). Local fragments and query strings are ignored; path segments are percent-decoded once. Unsupported Markdown (including reference-style links, multiline links and arbitrary CommonMark nesting) is not interpreted. Linked assets are checked for local existence from referenced Markdown but never opened. Use the checker only on a stationary synthetic local snapshot.

- `DEEP_REFERENCE`: the first breadth-first reference that makes a Markdown document reachable only through another file, rather than directly from `SKILL.md`. A nested link to another direct reference is not a depth finding.
- `REFERENCE_CYCLE`: a depth-first back edge that closes a cycle in the reachable Markdown graph, including a self-link. External/same-document fragment references are ignored.
- `MISSING_REFERENCE`: a referenced Markdown file links to a missing or non-regular local target.
- `UNSAFE_REFERENCE`: a referenced Markdown file links to an out-of-root, malformed or symlink path. The target is never followed.
- `INVALID_FIXTURE`: unusable root, read error, invalid arguments/UTF-8, or a reached bound. No partial findings.

Reports use stable codes, skill-relative source filenames, and 1-based line and column (UTF-16 units). They never echo link destinations or contents. Exit 0 means no findings, 1 means findings, and 2 means invalid input. Limits: 128 visited Markdown documents, 128 KiB per file, 1 MiB total, 5,000 lines per file, 4,096 UTF-16 units per inspected line, and 4,096 parsed links. No process invocation, downloading, external traversal, runtime dependencies, or network usage.
