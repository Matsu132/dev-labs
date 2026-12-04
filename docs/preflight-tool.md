# Preflight a local dev-labs tool

From the repository root, run the read-only preflight for one named package:

```sh
node scripts/preflight-tool.mjs mcp-catalog-lint
node scripts/preflight-tool.mjs agent-skill-evals-check
node scripts/preflight-tool.mjs --root "/path/to/dev labs" mcp-pagination-guard
```

The JSON result reports whether setup uses a root npm workspace or a standalone package, the setup working directory (relative to the repository), the actual Node version and supported version range, and the presence of that tool's expected entrypoints. For the explicitly registered build-free `agent-skill-evals-check`, it checks the saved source entrypoint instead of requiring a build. For packages without a CLI, it checks the compiled library entry point. A file is a presence check, not proof it is current or executable.

The preflight follows the checkout's Node engine constraint (currently `>=26.14.0 <27`), rather than requiring an exact CI patch. Use [`.nvmrc`](../.nvmrc) for the same runtime as CI and the package README for installation and build commands.

| Exit | Status | Meaning |
| --- | --- | --- |
| 0 | `ready` | Supported Node and expected artifacts present |
| 0 | `ready_no_build` | Supported Node and all registered source entrypoints present; no build expected |
| 1 | `missing_source_entrypoint` | Supported Node, but a registered source entrypoint is missing or not a file |
| 1 | `wrong_node` | Node is outside the supported stable range; artifact presence is still shown |
| 1 | `unbuilt` | Supported Node, but at least one artifact is missing or not a file |
| 2 | `unknown_package` | This repository tool name is not recognized |
| 2 | `invalid_checkout` or `invalid_arguments` | The provided checkout or invocation could not be interpreted |

The command does not write files, install dependencies, run artifacts or build commands, connect to GitHub, or replace CI verification. Use `node --test scripts/preflight-tool.test.mjs` to run the synthetic CLI tests.
