# MCP Registry Manifest Check

Run a bounded offline preflight before submitting a local `server.json`:

```sh
node packages/mcp-registry-manifest-check/cli.mjs ./server.json
node --test packages/mcp-registry-manifest-check/test/*.test.mjs
```

This dependency-free CLI checks a **local subset** of the [2025-12-11 server schema](https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json), the [Registry's version rules](https://github.com/modelcontextprotocol/registry/blob/main/internal/validators/validators.go), and [publishing requirements](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/official-registry-requirements.md). It validates the reverse-DNS naming form (the server component starts and ends with ASCII alphanumerics), 1–100 Unicode code point description, and concrete version identifier (including non-SemVer versions such as release labels with spaces). It checks the core package/remote fields and transport types. This preflight also requires at least one nonempty distribution array, more narrowly than the generic schema. Literal endpoint URLs receive a local syntax check; remote endpoints use HTTPS. URL templates keep their placeholder tokens and get a basic scheme/authority check only. The tool does not check substituted values, host reachability, or whether publication would allow the endpoint.

- **0**: local checks passed.
- **1**: parsed manifest has findings, printed as JSON with fixed codes and JSON Pointers (the empty pointer addresses the root).
- **2**: usage, unreadable input, malformed JSON, or more than 1 MiB of raw input. A fixed JSON error code goes to stderr and stdout is empty.

Input must be one local regular UTF-8 JSON file. The 1 MiB bound applies to raw local bytes, not the Registry's separate compact-record limit. Reports never echo arbitrary keys, values, input paths, or endpoint URLs. It does not fetch schema, expand URLs, check package ownership, run packages, confirm publisher identity, submit a manifest, or replace official server-side validation.

## Optional submission size measurements

`node packages/mcp-registry-manifest-check/cli.mjs --measure-submission ./server.json` adds a `size` object to the usual report without changing findings or exit codes.

- `inputBytes` counts bytes read locally, including whitespace. The 1 MiB safety bound still applies before parsing.
- `compactJsonEstimate.utf8Bytes` measures the parsed object encoded by JavaScript without whitespace. Compare it for orientation with the Registry v1.8.21 limit of 128 KiB. It is **not** the server's typed Go serialization, which can omit/normalize fields and escape values differently. A smaller estimate does not imply acceptance; a larger estimate is not definitive rejection.
- `coveredFields` counts Unicode code points and UTF‑8 bytes for package identifiers, package runtime hints, and remote URLs only. It marks when those string values exceed 4 KiB. At most 64 fields are displayed; `omittedFields` counts additional matching fields without assessing them. Other nested fields and publisher metadata are not evaluated by this mode; it always reports `registryAcceptance: "not-checked"`.

The Registry version and limits above are sourced from the [v1.8.21 release](https://github.com/modelcontextprotocol/registry/releases/tag/v1.8.21) and [validation parity change](https://github.com/modelcontextprotocol/registry/pull/1933). Nothing is sent to the Registry.
