# Agent Skill Evals Check

A dependency-free, offline shape and coverage checker for already saved synthetic Agent Skill eval fixtures. It never runs or interprets prompts, skill instructions, tools, assertions, models, or grading. Use it only on a user-owned or authorized checkout. It is not a skill runner or evaluation quality gate.

```sh
npm test
node bin/check.mjs --require-evals examples/sample-skill
node bin/check.mjs --require-evals --results examples/sample-runs.json examples/sample-skill
```

Use Node 26.14.0 or the repository's supported later Node 26. No install is needed. By default absent evals are optional; `--require-evals` or a supplied results file requires `evals/evals.json`. Each input document is a regular UTF-8 file limited to 256 KiB, with at most 128 eval cases, 16 referenced files per case, and 512 result rows.

The checker follows the [skill-creator eval schema](https://github.com/anthropics/skills/blob/main/skills/skill-creator/references/schemas.md#evalsjson) for `skill_name`, case IDs, prompts, expected outputs, and optional file lists. It interprets only the simple `name` field from SKILL.md frontmatter, not the body. Paths are literal POSIX-style paths under the chosen skill root; ambiguous paths, parent references, non-regular files, and symlinks are rejected. Referenced files are checked for existence and shape, never opened.

Use `--results` with one already saved benchmark-style JSON object containing a `runs` array of entries with integer `eval_id` values. A normalized run index of saved grading or timing results can use the same shape. The upstream per-run grading/timing files do not identify an eval by themselves; this checker does not guess IDs or scan run directories. Multiple runs may correspond to one case. `RESULT_WITHOUT_CASE` and `CASE_WITHOUT_RESULT` distinguish the two coverage gaps.

The JSON report contains only stable codes and zero-based indexes into the evals, results, or per-case file arrays. It never prints prompts, expected outputs, case IDs, content, grading evidence, timings or file paths. Exit 0 means no findings (including optional absence), 1 means findings, and 2 means invalid invocation or root.

### Local editor validation

The standalone [Draft-07 schema](schema/evals.schema.json) gives editor feedback for the saved case file. No schema download or configuration change is needed at runtime. In VS Code, a local workspace may associate it via its user/workspace settings (adapt the paths to your checkout; do not add the association or a `$schema` field to the fixture itself unless you want to):

```json
{
  "json.schemas": [
    {
      "fileMatch": ["/skills/*/evals/evals.json"],
      "url": "./packages/agent-skill-evals-check/schema/evals.schema.json"
    }
  ]
}
```

The schema checks document and case shape, safe integer ID range, nonblank prompt and expected output, and the bounded lexical form of optional file paths. It allows unrecognized fields like the CLI. The CLI remains authoritative for unique case IDs, actual skill folder/frontmatter name equality, file existence, symlinks, file/byte bounds (schema string length is not a UTF-16 or byte count), and optional results coverage. The schema does not execute or validate the meaning of a prompt.

The normal Node tests exercise the CLI. To additionally test accepted and rejected synthetic editor fixtures with a standards validator, run `python test/check-editor-schema.py` from this package directory if Python's `jsonschema` is already available locally. This optional check has no network or runtime dependency in the Node package.
