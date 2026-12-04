# Agent Skill authored scenario tag coverage

The [Agent Skills evaluation guide](https://agentskills.io/skill-creation/evaluating-skills#designing-test-cases) recommends varied prompts and edge cases. This checker measures whether the author's explicit scenario tags occur on saved cases, not whether a prompt is actually good or a case passed. Tags are this tool's optional companion format, not an Agent Skills requirement.

```sh
node packages/agent-skill-scenario-coverage-check/check.mjs packages/agent-skill-scenario-coverage-check/examples/evals.json packages/agent-skill-scenario-coverage-check/examples/valid.json
node --test packages/agent-skill-scenario-coverage-check/test/check.test.mjs
```

Supply two explicit regular UTF-8 JSON files, up to 256 KiB each, on Node 26.14.0. First, an eval object containing `evals` with up to 512 records carrying a nonnegative safe integer `id` (all other fields ignored). Second, a companion manifest with up to 64 `expectedTags` and 512 `caseTags` records of `{id,tags}`, with up to 64 tags per case. A tag is 1–64 lowercase ASCII letters, digits, or single hyphens between segments. Empty lists are permitted. Extra tags neither satisfy nor invalidate the expected set.

The checker flags uncovered expected tags, unknown case IDs, duplicate eval IDs, duplicate mappings, and duplicate tags; orphan IDs and IDs with ambiguous mappings cannot contribute to coverage. A valid tag repeated on one case is counted once. Tags are never inferred from prompt text, files, or output; those fields are not inspected. Findings give stable codes and one-based positions; they never print tags, IDs, prompts, or paths. Exit 0 means no findings in this profile, 1 means findings, and 2 means invalid input or usage. No evaluation, model calls, network, or dependency installation.
