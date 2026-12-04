# Saved Agent Skill grading summary check

Compare one saved `grading.json` summary with the Boolean results it is meant to count. The [Skill Creator grading schema](https://github.com/anthropics/skills/blob/main/skills/skill-creator/references/schemas.md#gradingjson) defines the per-expectation list and the pass/fail summary. This tool checks arithmetic only, not grading quality or the broader schema.

```sh
node packages/agent-skill-grading-summary-check/check.mjs packages/agent-skill-grading-summary-check/examples/valid.json
node --test packages/agent-skill-grading-summary-check/test/check.test.mjs
```

On Node 26.14.0, pass a single synthetic, regular UTF-8 JSON file (max 256 KiB). This profile reads an `expectations` array with up to 4,096 records carrying a literal Boolean `passed`, and a `summary` object with nonnegative safe integer `passed`, `failed`, and `total` counts. It verifies both agreement with the complete Boolean list and internal summary arithmetic. It omits a recomputed tally when expectation rows are missing or invalid. An explicit empty list with zero totals is consistent but marked empty, not evidence of test success. Rounded `pass_rate`, text, evidence, claims, tools, timing and other fields are ignored.

Output contains only fixed codes, summary field labels, numeric counts and one-based expectation positions. Exit 0 means no arithmetic findings in this profile; 1 means grading record findings; 2 means invalid syntax, input or usage. No execution, network, dependency installation or model calls.
