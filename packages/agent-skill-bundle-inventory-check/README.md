# Saved single-folder skill bundle inventory check

The [OpenAI Skills guide](https://developers.openai.com/api/docs/guides/tools-skills) describes the skill ZIP import format with one top-level folder containing `SKILL.md`. This offline checker models only the layout of a synthetic saved list of regular file paths. It does not read a ZIP, walk the filesystem, upload, or verify an actual import.

```sh
node packages/agent-skill-bundle-inventory-check/check.mjs packages/agent-skill-bundle-inventory-check/examples/valid.json
node --test packages/agent-skill-bundle-inventory-check/test/check.test.mjs
```

On Node 26.14.0 pass one explicit regular UTF-8 JSON fixture (max 256 KiB). It contains `entries` (up to 1,024 literal file paths, each beginning with a top-level folder) and `requiredCompanions` (up to 256 paths relative to that folder). These arrays are required; an empty companion array means no additional named files. Paths are case-sensitive and do not undergo normalization. The inventory contains files only, not directory markers or filesystem metadata. The bounded portable profile uses slash separators, no empty or dot path components, backslashes, colons, or ASCII control characters; limits are 512 UTF-16 code units and 32 segments per path. This tool never resolves or reads a listed path.

A single complete root must contain exact `SKILL.md` directly inside it and any explicitly listed companion files. If top-level structure is missing, ambiguous, or contains an invalid entry or an impossible file/ancestor pair, no file-presence conclusion is made. A file/ancestor finding gives the descendant and its first listed-as-file ancestor from the top of its path. Duplicate entries and companion requests are separate findings. Output gives codes, counts and one-based positions only, never paths. Exit 0 means no findings in the synthetic layout profile, 1 means findings, and 2 means invalid file or usage. Contents, archive integrity and actual import compatibility are not checked.
