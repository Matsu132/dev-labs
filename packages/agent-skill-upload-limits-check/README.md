# Saved Agent Skill upload limits check

This offline profile takes the **500 files per skill version, 25 MB per uncompressed file, and 50 MB total ZIP upload** thresholds from the [OpenAI Skills limits guide](https://developers.openai.com/api/docs/guides/tools-skills#limits-and-validation), checked **2026-12-04**. The guide uses MB rather than MiB and does not state an exact byte definition. The local profile deliberately uses decimal MB (1,000,000 bytes) as a conservative interpretation; an exact-limit result is not a guarantee of host acceptance. This check also does not assess bundle structure.

```sh
node packages/agent-skill-upload-limits-check/check.mjs packages/agent-skill-upload-limits-check/fixtures/sample.json
node --test packages/agent-skill-upload-limits-check/test/check.test.mjs
```

Input: one explicit strict UTF-8 JSON file (max 128 KiB), with `schemaVersion: 1`, `profile: "openai-skills-2026-12-04-decimal-mb"`, and optional `fileCount`, `zipBytes`, and `fileBytes` (up to 1,024 rows). Sizes are byte counts, not numeric strings or flattened MB values. Counts must be nonnegative safe integers. The file array is an ordered inventory of per-file nonnegative uncompressed byte counts, with null placeholders for unmeasured files. Omit unmeasured scalar fields. File count is independently supplied, not inferred; when both it and the array are recorded, inconsistent inventory lengths generate a separate finding. The archive size need not equal the uncompressed sum and is never inferred from it.


Each check reports under-limit, at-limit, over-limit, or unrecorded. Exit 0 means no findings; 1 means any overage, missing measurement, or inconsistent count; 2 means invalid metadata or usage. Outputs contain only fixed codes/statuses, profile limits, and zero-based file ordinals. The checker does not accept names, file contents, archive bytes, or paths inside its JSON. No archive creation, extraction, actual upload, request or charge.
