# Saved Nix MCP app-name parity check

Compare a synthetic saved app-name inventory with the explicit and default launch entries listed in MCP documentation. This is a **table parity check**, not a Nix expression parser or a launcher. It does not generate the inventory, evaluate a flake, invoke Nix, check app definitions or executable paths, inspect a store, look up another system, connect to anything, or start a server.

## Input and output

Use one regular UTF-8 JSON file, at most 64 KiB, with:

- `outputs.apps`: required map of system keys to arrays of app names. The normalized arrays contain attribute names only, not Nix objects or programs.
- `outputs.packages` and `outputs.legacyPackages`: optional, similarly shaped, explicitly saved names used only to classify an unsupported fallback. If omitted, no fallback evidence is available.
- `launchTable`: 1–128 rows, each with `system`, and either `route:"default"` or `route:"named"` plus `name`. Each group accepts up to 32 systems and up to 128 unique names per system. The conservative fixture alphabet is 1–64 characters: ASCII alphanumeric first, followed by ASCII letters, digits, underscore or hyphen. This is not a claim about all legal Nix identifiers.

The [Nix 2.35.2 manual](https://releases.nixos.org/nix/nix-2.35.2/manual/command-ref/new-cli/nix3-run.html#flake-output-attributes) documents `apps.<system>.default` for default lookup and `apps.<system>.<name>` for named lookup, followed by packages; only named lookup checks legacy packages. This checker recognizes saved fallback evidence but never treats it as satisfying an app claim. A package name does not prove a runnable program. Each lookup uses the table row's explicit system and never substitutes the system running this script.

```sh
node packages/nix-mcp-app-parity/index.mjs packages/nix-mcp-app-parity/example.json
node --test packages/nix-mcp-app-parity/test/cli.test.mjs
```

The mixed example exits 1. Results report zero-based row indexes and fixed codes without echoing the saved names:

| Code | Meaning |
| --- | --- |
| `NAMED_APP_MATCH` | Requested app name appears under the requested system. |
| `DEFAULT_APP_MATCH` | `default` appears under the requested system. |
| `UNSUPPORTED_PACKAGE_FALLBACK` | No matching app under the requested system, but a relevant fallback name is recorded there. This takes precedence over an app on another system. |
| `APP_ON_OTHER_SYSTEM_ONLY` | The same app name appears only in another system's app inventory. |
| `APP_MISSING` | No matching app or supported evidence of a fallback was saved. |

Exit 0 means every listed entry matched an app; exit 1 means at least one did not; exit 2 yields `INVALID_INPUT`. Results say nothing about unlisted launch routes or an incomplete inventory.
