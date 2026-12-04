# Agent Skill trigger dataset check

Check synthetic saved partitions before tuning a Skill description. The [upstream skill-creator description workflow](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md#description-optimization) uses labeled `query` / `should_trigger` entries and a separate held-out split. This tool accepts explicit `train` and `held_out` arrays of those rows. It does not split inputs, interpret prompts, select a skill, connect to a model, or measure routing.

```sh
npm test
node src/cli.mjs examples/clean.json
```

- `EXACT_CROSS_PARTITION`: the exact decoded JSON string appears in the other split.
- `NORMALIZED_CROSS_PARTITION`: no exact counterpart, but a row appears in the other split after trimming, folding ECMAScript whitespace runs to one space, and lowercasing with the default Unicode mapping. No Unicode normalization or semantic matching. Exact takes priority for each row.
- `CONFLICTING_LABEL`: the normalized text has both Boolean labels, within either split or across them. Report each participating row. Consistent duplicates entirely within a single split do not get a finding.
- `MISSING_POSITIVE` / `MISSING_NEGATIVE`: this partition contains no `true` / `false` label. An empty partition receives both.
- `INVALID_FIXTURE`: unreadable or malformed input, unsupported fields or exceeded bounds. No partial findings.

Reports print code, fixed partition name and zero-based row index (null when not tied to a row), never input text, label values, or file paths. Exit 0 means no findings, 1 means findings, and 2 means invalid input. Only one regular local UTF-8 JSON file, at most 512 KiB and 512 rows per split; each query is nonblank and at most 4,096 UTF-16 units. No dependencies or network access.
