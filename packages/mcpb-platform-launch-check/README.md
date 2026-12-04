# MCPB platform launch check

Compare the **declared** launch target inventory for selected OSes against a saved local file list. This is independent of the base MCPB manifest/entry-point checker.

```sh
node packages/mcpb-platform-launch-check/cli.mjs packages/mcpb-platform-launch-check/examples/manifest.json packages/mcpb-platform-launch-check/examples/files.json packages/mcpb-platform-launch-check/examples/matrix.json
```

Use a saved MCPB 0.3/0.4 manifest, JSON array of exact bundle-relative file names, and `{"platforms":["win32","darwin","linux"]}` (a nonempty subset). Under the [documented MCPB platform override configuration](https://github.com/modelcontextprotocol/mcpb/blob/main/MANIFEST.md#mcp-configuration), compare the command and positional argument array separately: an explicit member in the selected override replaces its base member, while an omitted member keeps the base member. Record override vs fallback and which member supplied each. Unknown override operations are unsupported; `env` is allowed but entirely outside this inventory check.

The bounded profile recognizes a literal relative slash path, a path beginning `./`, or a literal suffix after the exact `${__dirname}/` bundle anchor. It checks those strings against the supplied inventory only, never expanding the anchor or accessing a path. Ignore flags, absolute/URL-like arguments, and ordinary non-path argument tokens. Bare non-binary launchers (such as a runtime name) are marked unchecked, not resolved from PATH. A bare binary command is treated as a bundle-relative file name. Other placeholder forms are unconfirmed. For Windows binary commands the runbook requires an explicit `.exe` target to check; it reports an unconfirmed suffix rather than simulating host executable rewriting. The host-managed UV form is also explicitly unconfirmed.

Use regular local UTF-8 JSON files, at most 256 KiB each, 8,192 listed files and 256 arguments per selected configuration; duplicate keys, duplicate file paths and symlink input files are rejected. Reports contain indexes, sources and codes; no commands, arguments, placeholders or paths are echoed. Exit **0** means no inventory findings in scope, **1** findings or unconfirmed evidence, **2** invalid input. The tool doesn't expand variables, execute commands, inspect environment values, open inventories' file paths, unzip bundles, or guarantee a launch.
