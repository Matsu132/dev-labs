# Agent Skill name collision check

Compare explicit saved, synthetic Agent Skill metadata lists across locations. The [Agent Skills client guide](https://agentskills.io/client-implementation/adding-skills-support#handling-name-collisions) discusses names discovered in multiple places. This tool only reports overlaps; it does not choose which skill wins.

From the repository root with Node 26.14.0:

```sh
node packages/agent-skill-name-collision-check/check.mjs packages/agent-skill-name-collision-check/examples/first.jsonl packages/agent-skill-name-collision-check/examples/collision.jsonl
node --test packages/agent-skill-name-collision-check/test/check.test.mjs
```

Pass two to eight explicit regular UTF-8 JSON Lines files in the order you wish to compare them. Each file represents one caller-defined list. Each nonblank line is exactly a JSON object with the literal key `"name"` and an unescaped canonical skill name: 1–64 lowercase ASCII letters, digits, or single hyphens between segments. Empty lists are accepted. Files are bounded to 128 KiB and 512 nonblank records each. Input is not discovered implicitly; the program does not read any skill body, scan a directory, execute a skill, or use the network.

Output groups each name seen in two or more distinct list positions. It contains only fixed finding codes and one-based list and physical line numbers, ordered by first occurrence. Blank lines count toward line numbers; repeats confined to a single list do not produce a finding. Exit status 0 means no cross-list collisions, 1 means one or more collisions, and 2 means invalid usage or input. Invalid input returns only the first input error rather than partial collision results. Names and local paths never appear in reports.
