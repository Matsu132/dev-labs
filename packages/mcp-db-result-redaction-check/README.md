# MCP Database Result Redaction Check

Check synthetic, saved tabular result fixtures against explicit column redaction rules. The checker does not connect to databases, execute queries, rewrite cell data, or perform general PII detection. Use the repository's pinned Node.js 26.

```sh
node packages/mcp-db-result-redaction-check/cli.mjs \
  packages/mcp-db-result-redaction-check/fixtures/policy.json \
  packages/mcp-db-result-redaction-check/fixtures/clean.json
```

Pass one local policy followed by one saved result. Both must be regular UTF-8 JSON files up to 256 KiB. A saved result contains `columns` (at most 128 nonempty names) and `rows` (at most 500 arrays, each with one cell per column). Use synthetic fixtures, not real user data.

Policies have two explicit lists of at most 128 entries each. `sensitivePatterns` is nonempty and classifies names; `rules` sets how a matching name is handled. Rules apply even without a matching classifier pattern. Patterns are case-insensitive ASCII literal names, optionally prefixed or suffixed by `*` for suffix or prefix matching; place `*` on both ends for substring matching. Interior wildcards and regular expressions are unsupported. A rule specifies its `pattern`, its `treatment` (`absent` or `masked`), and a nonempty string `marker` only for `masked`. Markers are compared exactly, including case; null, non-string and other cells are not treated as masked.

- `SENSITIVE_COLUMN_PRESENT`: the schema includes a column whose rule says it must be absent, even with zero rows.
- `SENSITIVE_COLUMN_NOT_MASKED`: one or more cells differ from the specified marker; the finding includes only an affected-row count.
- `UNKNOWN_SENSITIVE_COLUMN`: a classifier identified a sensitive-looking name but the policy did not assign a treatment, even with zero rows.
- `CONFLICTING_POLICY_RULES`: overlapping applied rules disagree about treatment or marker, so no rule wins by input order.

Output includes the total row count, fixed finding codes and zero-based column indexes, never names, cell values, policy text, mask markers or paths. Exit status is **0** for no findings in the supplied fixture, **1** for findings, **2** for invalid arguments or inputs. A clean result says nothing about names the caller did not classify or future database results.
