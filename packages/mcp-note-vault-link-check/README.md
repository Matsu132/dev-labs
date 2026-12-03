# MCP Note Vault Link Check

Inspect a local **synthetic Markdown export** on Linux with Node.js 26 LTS and procfs available. The checker uses directory-relative file descriptors and does not follow symbolic links, read linked targets directly, open URLs, or modify files. Hard-linked and non-UTF-8 note files are rejected. Review any report before sharing it.

```sh
npm test
npm run check -- examples/vault
npm run check -- --show-relative-paths examples/vault
```

The examples intentionally show findings (exit 1). Default output contains codes, zero-based note indexes sorted by relative path, and one-based source line numbers. For synthetic filenames only, opt into a dictionary of safe relative paths. Filenames outside the portable alphanumeric/space/dot/underscore/hyphen subset are omitted from that dictionary. No note text, link destinations, or absolute paths are printed.

- `MISSING_WIKILINK_TARGET` and `AMBIGUOUS_WIKILINK` inspect `[[Name]]` by exact case-sensitive basename and `[[folder/Name#heading|alias]]` by exact root-relative path. The optional heading and alias are ignored.
- `MISSING_MARKDOWN_TARGET` checks simple inline relative links with a `.md` extension after percent-decoding, against the source note's folder. External URLs, images, absolute links and other file types are not checked. Links that leave the root cannot resolve.
- `NO_INBOUND_LINKS` and `NO_OUTBOUND_LINKS` are separate informational findings. Only resolved links to other notes count. Self-links, missing links, and ambiguous links do not add edges.

The parser skips escaped link openers, fenced code, and same-line inline code spans delimited by matching runs of unescaped opening backticks; escaped opening backticks are treated as literal text. It intentionally does not support all Markdown, including HTML, reference definitions, frontmatter semantics, inline-link titles or nested labels. Only lowercase `.md` files are scanned. Limits: 16 nested directories, 8,192 directory entries, 512 notes, 256 KiB per note, 8 MiB of note bytes in total, and 10,000 inspected note links. Exit 0 means no broken or ambiguous links; informational findings may still exist. Missing/unreadable roots, empty vaults, unsupported platforms and limits exit 2. There are no runtime dependencies.
