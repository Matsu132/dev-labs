# Saved workspace runtime import check

Check that literal runtime imports between supplied workspace packages have a corresponding declaration. The [pnpm workspace guide](https://pnpm.io/workspaces) explains workspace packages and the local workspace protocol, but this tool neither assumes pnpm nor verifies package resolution or version compatibility.

From the repository root on Node 26.14.0:

```sh
node packages/workspace-runtime-import-check/check.mjs packages/workspace-runtime-import-check/examples/clean.json
node --test packages/workspace-runtime-import-check/test/check.test.mjs
```

Supply one explicit regular UTF-8 JSON file (max 1 MiB), with `packages` (1–256 metadata objects) and `imports` (0–4,096 records). Each package has its canonical lowercase bare npm-style `name`, and may include `dependencies`, `optionalDependencies`, `peerDependencies`, and `devDependencies` maps with nonblank string ranges (max 512 entries per map). Ranges are not interpreted. Each import has `from` (a supplied package name) and a literal `specifier`; the caller supplies the runtime-only inventory and is responsible for its completeness. See the synthetic fixtures for the exact shape.

Scoped names consume both the scope and member segments; subpaths do not change the package being checked. Relative/absolute paths, package import aliases, URI schemes (including `node:`), Node built-ins, self-references, and names absent from the workspace are not audited. Runtime, optional, and peer declarations count for this presence-only check. An internal import with a development declaration only and one with no declaration receive different findings. A duplicate workspace name makes the inventory ambiguous and invalid.

Reports contain fixed codes, field labels and one-based record positions, never package names, source paths, ranges, or raw specifiers. Exit 0 means no findings, 1 means declaration findings and 2 means invalid or ambiguous input. There is no code or package-manager execution, implicit workspace discovery, network request, install, lockfile parsing, or export/alias resolution.
