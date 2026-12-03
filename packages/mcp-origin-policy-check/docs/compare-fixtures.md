# Compare two synthetic Host/Origin policies offline

Run this from `packages/mcp-origin-policy-check` after building:

```sh
npm run build
node bin/compare-fixtures.mjs examples/policy-fixture.json examples/proposed-policy.json
```

Pass exactly two regular local UTF-8 JSON files, each up to 64 KiB. The first is a [normal fixture](../examples/policy-fixture.json) with a baseline `policy` and `cases`. The second is just the proposed allowlist, with `hosts` and `origins` ([example](../examples/proposed-policy.json)). Use only synthetic `.invalid` domains, never actual policy records. The command evaluates the first file's cases unchanged as inputs against both allowlists; valid expectation labels are checked for shape but do not override the evaluation. A denial reason change without an allow/deny change does not count as a difference.

Output is one JSON object: `caseCount` and ascending, zero-based `changedIndexes`. Exit 0 means unchanged, exit 1 means at least one changed decision (the example changes case 1), and exit 2 emits `{"code":"INVALID_FIXTURE"}` for malformed or unreadable input. No header values, policy records or file names are printed. Neither file is modified, and no transport is used.
