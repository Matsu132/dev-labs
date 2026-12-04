# Check workspace and standalone install instructions

dev-labs uses [npm workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces/) for selected packages. Standalone setup starts inside the package instead. The checker compares only the root workspace list and an explicitly supplied procedure inventory; it does not parse or run commands, inspect README prose, look for packages, install dependencies, or contact npm.

```sh
node scripts/check-install-mode.mjs package.json /path/to/procedures.json
node --test scripts/check-install-mode.test.mjs
```

For example, use procedure JSON of this shape:

```json
[
  {"packagePath":"packages/mcp-catalog-lint","mode":"workspace","cwd":"."},
  {"packagePath":"packages/agent-skill-evals-check","mode":"standalone","cwd":"packages/agent-skill-evals-check"}
]
```

The checker accepts dev-labs' literal `workspaces` array of package paths, not npm glob patterns or object forms. Non-members are treated as standalone claims by this profile; absence from the list does not prove the package exists. A mismatched mode or working directory is reported by zero-based procedure index, with no paths or input text in the result. Exit 0 means the claims match, 1 means a mismatch, and 2 means malformed or unsupported input. Each JSON file is limited to 64 KiB, with up to 256 entries per list.
