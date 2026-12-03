# MCP README Install Parity Check

Compare a saved README's local launch examples with the package metadata in a saved [Registry `server.json`](https://github.com/modelcontextprotocol/static/blob/main/schemas/2025-12-11/server.schema.json). This only compares inert data: it never runs a command, expands an environment value, fetches any files, edits documents, or installs packages.

```sh
node packages/mcp-readme-install-parity-check/cli.mjs \
  packages/mcp-readme-install-parity-check/fixtures/matching.md \
  packages/mcp-readme-install-parity-check/fixtures/server.json
```

Use the repository's pinned Node.js 26. Supply two regular local UTF-8 files of at most 256 KiB each. The checker recognizes JSON-language Markdown fences (backtick or tilde), containing an `mcpServers` or `servers` object with local `command`, `args` and optional `env` entries. It ignores prose, shell snippets, JSON with unrelated objects, and remote-only entries. Collections are limited to 128 entries. Environment names use portable ASCII identifiers; environment values are opaque and never printed.

- `COMMAND_NOT_DECLARED`: command differs from all declared runtime hints and defaults (`npm → npx`, `pypi → uvx`, `oci → docker`).
- `PACKAGE_ARGUMENT_NOT_DECLARED`: the first package-position token does not match any package for that runtime. An unpinned token or an exact manifest version pin is accepted. The recognized pins are npm `name@version`, PyPI `name==version`, and OCI `image:version`. Python names match case-insensitively with punctuation aliases.
- `UNSUPPORTED_ARGUMENT_LAYOUT`: the runtime uses an unrecognized option before the package token. The checker handles common no-value npx/uvx switches and simple `docker run` options (`--rm`, `-i`, `-t`). It does not infer package positions for aliases, shell syntax or flags with values. Other explicitly declared runtimes take the first argument as the exact package identifier.
- `REQUIRED_ENV_NOT_DOCUMENTED`: no matching example contains a manifest environment name whose `isRequired` is true. `README_ENV_NOT_DECLARED`: a matching example uses an environment name not declared by any matched package.
- `NO_CLIENT_CONFIG`: no local client config was recognized. Invalid candidate JSON blocks or local entries have their own findings.

Reports show codes, fence line numbers, launcher-entry and package indexes, portable environment names, and only known public runtime names. They never show paths, raw package arguments or environment values. This does not compare every runtime/package flag or validate the full Registry schema. Exit status is **0** for no findings, **1** for findings, **2** for invalid arguments or input.
