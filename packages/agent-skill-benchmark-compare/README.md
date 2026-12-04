# Agent Skill paired benchmark comparison

Compare two bounded local saved synthetic [skill-creator benchmarks](https://github.com/anthropics/skills/blob/main/skills/skill-creator/references/schemas.md#benchmarkjson). The checker does not run cases, compare model output text, infer statistical significance, or pool runs.

```sh
npm test
node src/cli.mjs examples/before.json examples/before.json
node src/cli.mjs examples/before.json examples/after.json
```

Input is a JSON object with a `runs` array. Each run must provide `eval_id` (safe integer), exact nonblank `configuration` (up to 128 UTF-16 units), `run_number` (nonnegative safe integer), and `result` with numeric `pass_rate` in [0,1] plus nonnegative integer `passed`, `failed`, and `total` where passed + failed = total. Other fields are ignored, including metadata, raw outputs, notes, timing, and pooled summaries.

- Match the exact tuple `(eval_id, configuration, run_number)`, independent of row order. Duplicate tuples cannot be matched. Report each duplicate row and an unmatched singleton counterpart, if any. Missing counterpart rows are unmatched.
- A unique pair reports declared pass-rate changes, denominator changes, and full pass ↔ fail transitions. Full pass means all assertions passed and total was nonzero. Declared rates are compared as supplied (sometimes rounded upstream); a zero-total pair is reported as unscored, with no transition or rate claim. Changed denominators do not imply the same assertions or a valid performance comparison. Even with equal total, check that both sides used the same rubric and runner conditions before interpreting changes.
- Output contains matched tuple count, stable codes, zero-based before/after row indexes, and aggregate metrics for individual changed pairs (passed, total, declared rate). No raw keys, case data, paths, prompts, or evidence text.

Exit status 0 means no findings, 1 means comparison findings, and 2 means invalid args/file. Limits: two explicitly supplied regular UTF-8 JSON files, 512 KiB and 512 runs each. No symlinked final inputs, dependencies, or external calls.
