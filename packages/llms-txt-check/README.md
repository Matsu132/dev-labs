# llms-txt-check

Validate a saved `llms.txt` locally. This is a bounded Markdown subset based on the [llms.txt v2.1 proposal](https://llmstxt.org/#format), not a full CommonMark parser. No link fetching, local link access, prose scoring, inputs echoed, or dependencies.

```sh
npm test
node dist/cli.mjs examples/llms.txt
node dist/cli.mjs --strict examples/invalid.txt
```

The default profile accepts a BOM, ATX headings, heading-free or H3+ Markdown in the preamble, an optional `Base URL:`, one optional plain-text paragraph before each H2 list, and relative link destinations. An item is a flat single-line Markdown list item using an inline link, optionally followed by a colon and notes. Fenced code is not searched for headings. Indented items nested under a preceding item report `NESTED_LIST_ITEM` in both profiles, without linting the nested destination. This validator does not support Setext headings, reference links, nested lists, link titles, or multi-line items.

The explicit `--strict` authoring policy additionally rejects H3+ headings, relative destinations, and any prose under H2 headings. In this policy a section exactly titled `Optional` must appear at most once and last. These are stricter project preferences, not v2.1 requirements. Both profiles check for repeated URLs: absolute destinations are normalized with URL parsing; when explicit Base URL is absent, relative destinations are compared as written. No URL is fetched, and only HTTP(S) is accepted as an explicit scheme.

Findings print a stable code with one-based line and section indexes (or null), never title, URL, path, prose, note, or parser error. Exit status: 0 clean, 1 findings, 2 invalid arguments or unreadable/oversized/non-UTF-8 input. Input must be a regular file up to 256 KiB and 5,000 lines. Examples are synthetic.
