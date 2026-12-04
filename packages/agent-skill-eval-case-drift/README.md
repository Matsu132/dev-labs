# Agent Skill eval case drift

Compare two saved synthetic authored case files using the [upstream evals.json fields](https://github.com/anthropics/skills/blob/main/skills/skill-creator/references/schemas.md#evalsjson). A stable case ID can hide a changed task even if benchmark run positions still line up. This checker compares case definitions only, never benchmark runs, grading, or actual task behavior.

```sh
npm test
node src/cli.mjs examples/before.json examples/before.json
node src/cli.mjs examples/before.json examples/after.json
```

Supply two regular UTF-8 JSON files, at most 256 KiB and 128 rows each. Both need the same portable `skill_name` and an `evals` list; each row has a safe integer `id`, nonblank `prompt`, and nonblank `expected_output`. Other extra fields such as file lists are ignored without opening anything they name. Reordering the case list does not change matching. Changes to either compared text field are exact decoded string changes, including whitespace; no semantic scoring.

`CASE_ADDED`, `CASE_REMOVED`, `PROMPT_CHANGED`, and `EXPECTED_OUTPUT_CHANGED` distinguish the forms of drift. If an ID repeats on either side, `DUPLICATE_CASE_ID` marks repeated rows and that ID is excluded from all comparisons, not marked as an addition or removal. Reports contain only codes and zero-based row positions (null when not applicable); no names, IDs, prompt/expectation values or paths. Exit 0 clean, 1 drift/ambiguity, 2 invalid files or different skill names. No execution, dependency installation, external calls, models or network.
