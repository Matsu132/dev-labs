# Saved Agent Skill SPDX membership check

The [SPDX v2.3.1 files-analyzed field](https://spdx.github.io/spdx-spec/v2.3.1/package-information/#78-files-analyzed-field) distinguishes an explicitly unanalyzed package from the default true. The [relationships chapter](https://spdx.github.io/spdx-spec/v2.3.1/relationships-between-SPDX-elements/) describes containment. Check a caller-normalized synthetic snapshot, not a raw SPDX document or its conformance.

```sh
node packages/agent-skill-spdx-membership-check/check.mjs packages/agent-skill-spdx-membership-check/fixtures/sample.json
node --test packages/agent-skill-spdx-membership-check/test/check.test.mjs
```

Pass one explicit strict UTF-8 JSON fixture (128 KiB max). Use `schemaVersion: 1`, a local `selectedPackageId`, up to 128 `packages` rows (local `id` and optional boolean `filesAnalyzed`), up to 512 known `fileIds`, up to 1024 `directMembers` rows (`packageId`, `memberId`), and up to 512 caller-expected `expectedFileIds`. Author only already-normalized direct containment edges. Local IDs must fit `SPDXRef-` followed by 1–96 ASCII alphanumeric, dot or hyphen characters; no external document references or special placeholder values. Package/file catalogs and expectations must be unique. Duplicate normalized edges are deduplicated when counting files.

An explicitly unanalyzed selected package returns `not-analyzed` without a membership conclusion. Analyzed packages compare declared direct file members only: package-valued members and edges for other packages do not establish file membership. A dangling selected member or expected file ID is an invalid reference finding, distinct from a known but unlisted file. Counts and zero-based ordinals only; no raw IDs, file paths or content are printed. Exit 0 means no membership findings (including not analyzed); 1 findings; 2 invalid input. No file discovery, SBOM generation, signature/legal/provenance claims or requests.
