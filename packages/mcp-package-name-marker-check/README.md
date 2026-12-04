# MCP Package Name Marker Check

Check whether one selected package's locally saved name marker agrees with the `name` in a saved `server.json`. The [Registry package-type guide](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/package-types.mdx) specifies different markers by package type.

```sh
node packages/mcp-package-name-marker-check/cli.mjs npm packages/mcp-package-name-marker-check/examples/server.json packages/mcp-package-name-marker-check/examples/package.json
node packages/mcp-package-name-marker-check/cli.mjs pypi packages/mcp-package-name-marker-check/examples/server.json packages/mcp-package-name-marker-check/examples/description.md
node packages/mcp-package-name-marker-check/cli.mjs oci packages/mcp-package-name-marker-check/examples/server.json packages/mcp-package-name-marker-check/examples/oci-config.json
```

- `npm`: read top-level `mcpName` in saved `package.json`.
- `pypi`: read saved package README/description text. This deliberately restricted local subset recognizes a complete standalone `mcp-name: NAME` line or a marker occupying a single HTML comment line. It does not interpret Markdown, render the README, or infer inline/embedded variants. Multiple standalone declarations are reported as ambiguous even if they agree.
- `oci`: read the saved [image configuration](https://github.com/opencontainers/image-spec/blob/main/config.md) JSON's `config.Labels["io.modelcontextprotocol.server.name"]`, the location [checked by the Registry validator](https://github.com/modelcontextprotocol/registry/blob/main/internal/validators/registries/oci.go). Do not supply an image index, image manifest, Dockerfile, or an inspect-command envelope.

The manifest must declare the selected `registryType`; this is not full manifest validation or a check that the caller supplied the right artifact. Name comparison is literal and case-sensitive within a conservative reverse-DNS-like ASCII subset; no DNS or account checks. Both files must be local UTF-8 regular files of at most 128 KiB; symlink input files are not accepted. Duplicate JSON properties, including escaped aliases, are rejected rather than overwritten. Exit **0**: clean; **1**: missing, duplicated, invalid or mismatched marker; **2**: unsupported type, unreadable or invalid input. Reports print fixed codes only, with source labels or counts when useful. This checks metadata parity, not ownership, registry accessibility, authentication, deployment, or publication.
