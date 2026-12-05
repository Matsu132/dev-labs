# Read a saved Inspector configuration-source record

Use this example when a teammate saved how a normal MCP Inspector 2.17.0 CLI run was configured and you need to tell which kind of source it selected. It does not tell you which file was loaded successfully.

The [2.17.0 release notes](https://github.com/modelcontextprotocol/inspector/releases/tag/2.17.0) include [the precedence fix](https://github.com/modelcontextprotocol/inspector/pull/3034): the explicit `--config` can override the environmental default, but an explicit `--catalog` and an explicit `--config` still conflict.

| Recorded inputs | Interpretation |
| --- | --- |
| Both explicit flags | Explicit conflict |
| Only explicit `--config` | Config option; ignore the fallback |
| Only explicit `--catalog` | Catalog option; ignore the fallback |
| Neither explicit flag, environment default recorded | Environment default |
| Neither flag nor environment default, all confirmed absent | No override recorded; not proof a default file exists |
| Missing evidence could change the above answer | Unknown |

The input fields are presence only: `present` means a nonblank option or value was observed, `absent` means omission was confirmed, and `unrecorded` means unknown. An unrecorded fallback does not make a known explicit choice uncertain. This fixture excludes ad-hoc launches, other clients and versions, paths, configuration parsing, and live checks.

Run from the repository root: `node --test docs/dec5-inspector-config-source/check.test.mjs`.
