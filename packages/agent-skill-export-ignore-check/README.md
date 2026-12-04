# Saved Agent Skill export-ignore check

[Git archive attributes](https://git-scm.com/docs/git-archive.html#gitattributes) allow files or directories marked `export-ignore` to be omitted, and [Git attributes](https://git-scm.com/docs/gitattributes) distinguishes set, unset, string-valued and unspecified states. This narrow profile compares already-evaluated **boolean-style** states to an author's required exact path list. It does not infer whether anything belongs to a real export.

```sh
node packages/agent-skill-export-ignore-check/check.mjs packages/agent-skill-export-ignore-check/fixtures/sample.json
node --test packages/agent-skill-export-ignore-check/test/check.test.mjs
```

Use one explicit synthetic JSON manifest (strict UTF-8, max 128 KiB): `schemaVersion: 1`, up to 512 `requiredPaths`, and up to 1024 `evaluations`, each with `path` and `state` (`set`, `unset`, `unspecified`). No evaluation row means `unrecorded`, never `unspecified`. Use exact case-sensitive relative slash-separated strings with no empty/dot components or control characters (up to 384 UTF-16 code units and 24 segments). Duplicate paths per list, arbitrary string-valued attributes, malformed input and extra fields are out of profile and rejected. An explicit snapshot state is not proof of inclusion: this check neither resolves ancestor attributes nor reads archive contents, checks path existence or interprets attribute patterns/options.

Output contains only fixed codes, ordered states and zero-based requirement positions; no paths are printed or opened. Exit 0 means no `set` or `unrecorded` for required paths; 1 identifies those states; 2 means invalid usage/metadata. No invocation of Git, filesystem enumeration, archive work, or network.
