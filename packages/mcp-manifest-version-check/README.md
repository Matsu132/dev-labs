# MCP Manifest Version Check

Compare saved release manifests that are expected to move together for one MCP project. Unlike a single-manifest schema linter or a checker for versions reported in documentation samples, this tool compares release version fields across distinct files.

```sh
node packages/mcp-manifest-version-check/cli.mjs \
  --lockstep-package-index 0 \
  packages/mcp-manifest-version-check/fixtures/agree/server.json \
  packages/mcp-manifest-version-check/fixtures/agree/package.json
```

Use the Node.js 26 pinned in the repository. Pass local regular UTF-8 files up to 256 KiB each, with at most one of each supported basename:

- `server.json`, `package.json`, bundle `manifest.json`, plugin `plugin.json`: version at the top-level `/version` JSON Pointer. Other keys are not printed or interpreted.
- `pyproject.toml`: pass a minimal saved snapshot consisting of `[project]` and one `version = "1.2.3"` line (single quotes also work), plus optional blank lines and comments. The tool does not parse general TOML, dynamic Python versions, or PEP 440 versions outside SemVer.

For `server.json`, pass a repeatable `--lockstep-package-index N` (zero-based, 0–63) for same-release package entries that your project requires to match its server version. The [Registry format](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/generic-server-json.md) carries separate server and package version fields, so the checker does not assume independently versioned packages must match. It does not compare package entries unless explicitly selected.

- `MANIFEST_VERSION_DRIFT`: two readable manifests have different valid exact SemVer strings.
- `SERVER_PACKAGE_VERSION_DRIFT`: a selected package has a valid version different from the server version.
- `INVALID_SEMVER`: absent or non-SemVer version. Only valid release version strings are printed; invalid values, absolute paths and other manifest content are not shown.
- `INSUFFICIENT_INPUT`: fewer than two readable manifest snapshots, including after read errors.
- `UNREADABLE_MANIFEST` or `INVALID_LOCKSTEP_INDEX`: a snapshot cannot be read or parsed, or a selected entry is missing/malformed.

Comparisons are literal, including prerelease and build metadata. Output is deterministic and does not change, install, fetch, or publish anything. Exit codes: **0** for agreement; **1** for drift or invalid version values; **2** for insufficient input, unreadable inputs or invalid arguments/indexes.
