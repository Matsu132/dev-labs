# mcp-container-runtime-check

Check a saved Dockerfile and/or saved JSON equivalent of a Compose service against one selected package in a saved MCP Registry `server.json`. A static snapshot is not runtime evidence. This tool never runs a command from a fixture, starts Docker/Compose, resolves environment variables, fetches an image, contacts a registry, or reads a referenced file.

```sh
npm test
node src/cli.mjs examples/server.json --dockerfile examples/Dockerfile
node src/cli.mjs examples/server.json --dockerfile examples/Dockerfile.drift --compose examples/compose.drift.json
```

### What is compared

- **Transport:** `packages[i].transport.type` can be `stdio` (any registry type) or `streamable-http`/`sse` (OCI). Select `--package-index N` when there are multiple packages. A declared container port and a published host port are distinct findings for stdio. For HTTP, any Dockerfile `EXPOSE`, Compose `expose`, or Compose `ports` supplies an explicit port declaration; none of these proves listening, and HTTP need not publish a host port. No checks are inferred from registry `remotes`, inherited image metadata, or the host.
- **Command:** Standard Registry fields such as `runtimeHint`, `runtimeArguments` and `packageArguments` are launcher/package metadata, not an OCI image entrypoint. An optional explicit local project contract in `_meta["io.github.matsu132/container-runtime"].packageArgv` maps stringified package indexes to expected exec-form argument arrays. This is not a Registry-standard command field. Without the contract the command check is skipped. With it, the checker compares the combined Dockerfile `ENTRYPOINT` + `CMD` or applicable Compose overrides. Unknown base-image metadata and opaque shell forms produce “unverifiable”; they are never guessed or run.
- **User:** Report when the final Dockerfile stage lacks a verifiable explicit non-root `USER` declaration (including from a previous named stage used as its base). Compose's explicit `user` is checked separately. Compose-only input without one is unverified. Named users do not prove the image's numerical UID.
- **Environment:** Flag nonempty literal declarations whose names have a case-insensitive underscore-delimited `TOKEN`, `SECRET`, `PASSWORD`, `PASSWD`, `API_KEY`, `ACCESS_KEY`, `PRIVATE_KEY`, or `CREDENTIAL(S)` segment. A plain variable reference is not a literal (a single-quoted Dockerfile reference is literal). This heuristic never validates credentials or evaluates expansion.
- **Base images:** Report explicit or implicit `latest` tags, except a digest-pinned reference, an earlier stage, `scratch`, or a variable-dependent reference. No tag metadata is fetched.

### Supported input

UTF-8 regular files, each at most 256 KiB. Dockerfile: up to 5,000 lines; single physical instructions only, no continuations or here-documents. Supports simple `FROM` with optional platform and named stage, exec-form or opaque shell-form `ENTRYPOINT`/`CMD`, `USER`, numbered `EXPOSE` with optional tcp/udp, and single-line legacy or key-value `ENV`. Other ordinary one-line instructions are ignored. There is no build execution or variable resolution.

Compose input is JSON with a `services` object. Pass `--service name` for multiple services. Supported properties: array/null/empty-string command/entrypoint (other strings are opaque), `user`, `ports` (port numbers, simple `host:container` strings, or objects with numeric `target`), `expose` (port numbers with optional protocol), and `environment` as an object of strings or null. No includes, extends, custom build targets, network-mode inference, YAML parsing, short-form IP bindings, or interpolation. Dockerfile input refers to the selected service's image recipe when supplied together; the tool does not establish that image provenance.

Reports use constant file roles (`Dockerfile` or `compose.json`), stable codes, 1-based Dockerfile line numbers when applicable, and variable names for credential findings. No input filename, image, command, port, user, environment value, or exception text appears. Exit 0: no findings; exit 1: findings; exit 2: unsupported or malformed input, only `INVALID_FIXTURE`.

Primary references: [Dockerfile](https://docs.docker.com/reference/dockerfile/), [Compose container specification](https://docs.docker.com/reference/compose-file/container-spec/), and [MCP Registry server.json examples](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/generic-server-json.md).
