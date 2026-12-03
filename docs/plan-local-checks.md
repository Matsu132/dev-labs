# Plan local checks from changed paths

From the repository root, using the Node.js version in [`.nvmrc`](../.nvmrc), supply a UTF-8 JSON array of repository-relative Git paths. The planner reads only the list, so paths that refer to deleted files are accepted. Use forward slashes, including on Windows.

```sh
node scripts/plan-checks.mjs paths.json
```

Or pass `-` to read the JSON from standard input:

```sh
printf '%s\n' '["package-lock.json","packages/codegraph-viewer/src/index.ts","docs/notes.md"]' | node scripts/plan-checks.mjs -
```

- A known package path or its workflow file selects its local lint (where available), type-check and test commands. Commands include the working directory; use each package's existing setup before running its checks.
- A root `package.json` or `package-lock.json` selects both root workspaces. A change to `.nvmrc` selects all packages.
- Markdown in the root, `docs/`, `skills/` and `.github/ISSUE_TEMPLATE/`, plus the root `LICENSE`, is classified as documentation unless a package rule applies.
- Unclassified paths are listed, even when the same change also selects known checks. A plan with `needs_manual_check` is not an all-clear.

Output is one deterministic JSON object with `status`, `checks`, `documentation`, and `unclassified`. The status is `package_checks`, `docs_only`, `no_changes`, or `needs_manual_check`. Valid plans exit 0; an invalid invocation or input exits 2 with a diagnostic on standard error. The list is limited to 4,096 paths and 256 KiB.

The recommendations are not a complete model of GitHub Actions, and do not cover every smoke test, audit, or workflow rule. The planner does not execute the commands, install dependencies, access GitHub, or enforce CI.

Run the synthetic CLI tests:

```sh
node --test scripts/plan-checks.test.mjs
```
