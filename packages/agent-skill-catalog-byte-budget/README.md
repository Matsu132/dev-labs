# Saved Agent Skill catalog byte budget

Measure how much of a saved synthetic inventory is contributed by its display names and descriptions. [OpenAI's skill-building guide](https://learn.chatgpt.com/docs/build-skills) and the [Agent Skills client guide](https://agentskills.io/client-implementation/adding-skills-support#the-core-principle-progressive-disclosure) describe progressive disclosure of skill metadata. This is a local byte-budget profile, not a token estimate or a simulation of any host's filtering or truncation.

```sh
node packages/agent-skill-catalog-byte-budget/check.mjs packages/agent-skill-catalog-byte-budget/examples/mixed.json
node --test packages/agent-skill-catalog-byte-budget/test/check.test.mjs
```

Use Node 26.14.0 and pass one explicitly selected regular UTF-8 JSON file up to 256 KiB. The object contains `budgetBytes` (nonnegative safe integer) and `catalog` (0–512 rows with string `name` and `description`, each up to 16,384 UTF-16 code units). Empty strings are permitted; lone surrogate code units are rejected. Other fields are ignored. This is not a skill metadata linter.

For each row, count the UTF-8 bytes of the two decoded strings and add them together. No JSON quotation, separators, external line breaks, or host formatting are counted; characters within the decoded strings, including line breaks, are counted. The sum and cumulative totals follow the given row order. The first row whose cumulative total is at least the budget and the first that exceeds it are reported separately (null when no row matches). At-budget is allowed; no rows means no crossing position even when the budget is zero. The example intentionally reaches 9 bytes and subsequently exceeds it.

Only ordinal rows, numeric counts, and fixed codes are printed; names and descriptions are not exposed. Exit 0 means within budget, 1 means exceeded, and 2 means invalid input or usage. No execution, network, dependencies, or model calls.
