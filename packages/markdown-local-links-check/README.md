# Offline Markdown links

Check explicitly named `README.md`, `README.ja.md`, and Markdown files under `docs/` against the supplied local repository root. File targets can be anywhere inside that checkout. No URLs are fetched and no Markdown or embedded code is executed.

```sh
node packages/markdown-local-links-check/cli.mjs . README.md README.ja.md docs/mcp-tool-selection.md
node --test packages/markdown-local-links-check/test/cli.test.mjs
```

The supported subset is single-line inline links/images with plain or angle-bracket destinations and simple ATX headings. Balanced brackets in labels (including linked images) and spaces or tabs around a destination are allowed. Files must exist with the exact case. For local Markdown destinations, heading IDs lowercase text, remove punctuation, replace spaces with hyphens, and number duplicate headings (`topic`, `topic-1`, …). Interpret Markdown ASCII punctuation escapes, numeric character references, and the named references `amp`, `lt`, `gt`, `quot`, `apos`, and `nbsp` before classifying links. Other named references are left as written. Decode percent-encoded link paths and fragments (including UTF-8 Japanese text) before comparison. A fragment without a filename uses the current document. Links to non-Markdown files are only checked for file existence. See GitHub's [relative links](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#relative-links) and [section links](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#section-links).

This is not a general Markdown renderer. It skips external/scheme links, root-relative URLs, query-bearing destinations, fenced and indented code blocks at document level, and same-line inline code. It does not resolve reference-style links, link titles, nested parentheses, multi-line links, Setext headings, custom HTML anchors, or renderer plugins. A link to an unsupported heading or custom anchor may report a missing anchor; do not assume this checker reproduces every GitHub slug rule.

No directory links, symlinks within the selected stable checkout, or references escaping it are followed. Up to 32 sources, 128 targets/directories, 1,500 links, 4,096 entries per inspected directory, and 256 KiB per Markdown input. Output has stable codes, zero-based index into supplied sources, and one-based line when available; paths and text are omitted. Exit 0 means no findings, 1 means findings, 2 means invalid invocation/root.
