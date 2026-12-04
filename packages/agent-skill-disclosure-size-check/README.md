# Saved Agent Skill disclosure size check

The [Agent Skills specification](https://agentskills.io/specification#progressive-disclosure) distinguishes startup metadata, activated instructions, and resources loaded on demand. Compare independently supplied measurements of the latter two stages against explicit caller budgets. This is an offline policy check, not a conformance test or token estimate.

```sh
node packages/agent-skill-disclosure-size-check/check.mjs packages/agent-skill-disclosure-size-check/fixtures/sample.json
node --test packages/agent-skill-disclosure-size-check/test/check.test.mjs
```

Supply one synthetic strict UTF-8 JSON file (128 KiB max) containing `schemaVersion: 1`, a single `body` row and up to 256 ordered `references` rows. Each row supplies a `budget` object with non-negative safe integers `utf8Bytes` and `lines`; optional `measurement` provides either or both of the corresponding counts. Use a consistent upstream definition of physical lines and the UTF-8 byte count of the body/reference text; no text or file path belongs in this manifest. Omitting a count means unrecorded, not zero; null and non-integer counters are invalid. Exact limits pass; each separately over-budget or missing dimension generates a finding. References are identified by zero-based ordinal. Reports contain only supplied counts, positions and status codes. Exit 0 means clean, 1 over-budget or unrecorded, 2 invalid file/input. It does not access any reported text, discover links, read real Skills, tokenize, infer provider behavior, make requests, or set a default policy.
