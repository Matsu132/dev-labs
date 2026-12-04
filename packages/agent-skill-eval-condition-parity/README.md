# Agent Skill evaluation condition parity

Compare two explicit synthetic saved evaluation metadata snapshots, not their outcomes. The [upstream benchmark schema](https://github.com/anthropics/skills/blob/main/skills/skill-creator/references/schemas.md#benchmarkjson) records executor and analyzer labels, case selection, and per-configuration trial counts. Equal values do not establish that all conditions were controlled or the outcomes comparable.

```sh
npm test
node src/cli.mjs examples/before.json examples/after.json
```

Both files need a `metadata` object. Optional compared fields: `executor_model`, `analyzer_model`, and local-only `fixture_revision` (nonblank exact strings, at most 128 UTF-16 units), `evals_run` (up to 128 unique safe integers, compared as a set), and `runs_per_configuration` (nonnegative safe integer). The two trial plan fields are classified separately. Empty selection and zero runs are explicitly recorded, not missing. Other fields, results and raw artifacts are ignored; `fixture_revision` is a local metadata convention, not part of the upstream schema.

Output contains fixed field identifiers and `MATCH`, `CHANGED`, `MISSING_BEFORE`, `MISSING_AFTER`, or `UNRECORDED_ON_BOTH`. Labels, case IDs, counts and paths are never emitted. Exit 0 means no differences among recorded fields (both missing is not proof of match), 1 means changes or one-sided absence, and 2 means invalid input. Inputs must be two regular local UTF-8 JSON files up to 256 KiB each. This tool never grades, weighs outcomes, invokes a model, reads an artifact named by metadata, or makes external requests.
