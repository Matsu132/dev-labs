# MCP Bundle Manifest Check

Check a saved MCP Bundle manifest and a saved file listing without opening an archive or running the bundled server:

```sh
node packages/mcpb-manifest-check/cli.mjs ./manifest.json ./files.json
```

The listing is a JSON array of relative POSIX file paths, for example `["manifest.json","server/example"]`. The checker matches the declared entry point against that list only; it does not verify that listed files are really in a bundle. Absolute, parent, and ambiguous path segments are rejected without filesystem lookup. Both inputs must be regular UTF-8 JSON files of at most 1 MiB. The listing accepts at most 10,000 entries, inspected configuration collections at most 1,000 each, and relative paths at most 32 segments or 1,024 characters.

This covers selected [MCPB manifest rules](https://github.com/modelcontextprotocol/mcpb/blob/main/MANIFEST.md#field-definitions) for versions 0.3 and 0.4. The official version key is `manifest_version` (the deprecated spelling is `dxt_version`), not `mcpb_version`. Supported server types are node, python, binary, and uv (0.4). By default this checker retains its host-managed UV profile, which accepts an omitted `mcp_config`; other server types need it. To apply the [`v2.1.2` tagged schema](https://github.com/modelcontextprotocol/mcpb/blob/v2.1.2/src/schemas/0.4.ts) requirement for `server.mcp_config` on every 0.4 server type, add `--require-mcp-config-v2.1.2` before the paths. This checks this one version-specific rule, not the complete schema or runtime launch, and does not change 0.3 handling. Tool descriptions are optional in the [official schema](https://github.com/modelcontextprotocol/mcpb/blob/main/src/schemas/0.4.ts). To require them as a local release policy, pass `--require-tool-descriptions` before both input paths. The two flags may be combined in either order.

The checker scans only user-config reference tokens in the declared command, args, env and platform overrides. It reports undefined and unused options without substituting or echoing names or values. A local policy flags a missing `sensitive: true` on names whose tokens suggest a password, passphrase, token, credential, secret, API key, or private key. It never tests actual credentials, reads environment variables, interprets defaults or commands, opens paths from the listing, unpacks archives, installs, signs, publishes, or performs network access.

Exit 0 is clean; 1 reports findings; 2 returns a fixed stderr-only input code. Report paths are logical locations, with ordinal positions for dynamic keys rather than key names.
