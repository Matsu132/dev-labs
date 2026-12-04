# Agent Skill repeat outcomes

Summarize one saved synthetic benchmark without pooling configurations or making a statistical claim. The [Agent Skills evaluation guide](https://agentskills.io/skill-creation/evaluating-skills) distinguishes repeated runs from single-run estimates. This tool uses a bounded subset of the [upstream benchmark row shape](https://github.com/anthropics/skills/blob/main/skills/skill-creator/references/schemas.md#benchmarkjson).

```sh
npm test
node src/cli.mjs examples/sample.json
```

Input: a regular local UTF-8 JSON file with a `runs` array (up to 512 KiB and 512 rows). A row needs a safe-integer `eval_id`, nonblank `configuration` (128 UTF-16 units at most), nonnegative safe-integer `run_number`, and `result.passed`, `result.failed`, `result.total` as nonnegative safe integers with passed + failed = total. Extra fields (evidence, labels, notes, raw result and pass-rate metadata) are not used or shown.

Group by exact decoded `eval_id` and `configuration`, independent of input order. A nonzero-total run fully passes when every assertion passed; otherwise it fails. A zero-total run is unscored. A repeated trial number in one group excludes every instance of that number, even if the rows agreed, and emits `DUPLICATE_TRIAL` by position. The same number in another group is independent metadata, not a duplicate.

Each row-position-keyed group reports counts of passed, failed, unscored, and ambiguous rows. Classification is `ALL_PASSED`, `ALL_FAILED`, or `MIXED` for two or more scored runs, `SINGLE_SCORED_RUN` for exactly one, `UNSCORED` if no scored but some unscored remain, and `AMBIGUOUS_ONLY` when every row is excluded as duplicate. Unscored and ambiguous runs never count as failures. There is no cross-group metric or output of keys, names or paths. Exit 0 valid nonduplicate observations (mixed is allowed), 1 duplicates, 2 invalid input with no partial report. No eval execution, retries, network, dependencies, or statistical significance inference.
