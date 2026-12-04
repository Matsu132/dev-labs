# WebMCP declarative metadata check (offline)

Check a hand-authored synthetic metadata inventory against a narrow local profile informed by the [Chrome WebMCP Declarative API preview, updated 2026-09-25](https://developer.chrome.com/docs/ai/webmcp/declarative-api). This is not browser conformance, accessibility verification, or a guarantee of tool registration. Preview behavior may change.

Run from the repository root with Node 26.14.0:

```sh
node packages/webmcp-declarative-metadata-check/check.mjs packages/webmcp-declarative-metadata-check/fixtures/sample.json
node --test packages/webmcp-declarative-metadata-check/test/check.test.mjs
```

The JSON envelope is `{"schemaVersion":1,"forms":[]}`. Each form has `controls`, `groups` and optionally the saved declaration texts `toolname` and `tooldescription`. Controls describe only `name` and optional `toolparamdescription`, `label` (already-associated readable label text), and `aria-description`. The local profile selects the first nonblank source in that order, not the browser's exact handling of empty attributes or accessible-name computation. Groups explicitly save `name` (shared control name) and `label`; matching uses exact strings. The grouping/duplicate rules are local quality checks, not specification requirements. Repeated control names are valid in this profile. All reported ordinals are zero-based.

Profiles allow up to 32 forms, 96 controls and 32 groups per form, 512 UTF-16 code units per text, and 128 KiB of strict UTF-8. Missing/blank metadata yields findings; invalid types, extra fields, and oversize inputs are rejected. Exit 0 means clean; 1 means metadata findings; 2 means invalid input or usage. Reports contain only fixed codes, indexes and counts. Use only synthetic metadata, not form field values or identifying text. No HTML, DOM, file discovery, submission, browser or network access.
