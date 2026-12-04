# Static release exercise

All identifiers below are fictional placeholders. Do not run these launchers,
pull artifacts, load the host configuration, or submit the manifest. The
example intentionally has no owned namespace, published package or image.
The README-style snippets are for a host that accepts an `mcpServers` object.
An empty environment value here is a visible placeholder, not a usable
configuration; use the documented injection mechanism for your actual host.

## Fictional README

```json
{
  "mcpServers": {
    "demo-npm": {"command":"npx","args":["-y","@sample-invalid/mcp-demo@1.2.3"],"env":{"DEMO_SECRET":""}},
    "demo-python": {"command":"uvx","args":["sample-invalid-mcp-demo==1.2.3"],"env":{"DEMO_SECRET":""}},
    "demo-container": {"command":"docker","args":["run","--rm","-i","-e","DEMO_SECRET","registry.invalid/sample/mcp-demo:1.2.3"],"env":{"DEMO_SECRET":""}}
  }
}
```

Choose only the distributions you actually maintain. The Docker `-e` option
passes the named environment input from the Docker process on the host into
the container without putting its value in the example arguments. Do not use
`-t` for stdio MCP. The dev-labs README checker does not parse options with
values such as this Docker `-e` form; review its argument layout manually.
The checks below read a local fixture. They do not validate that this host
can actually launch any artifact.

## Run the read-only gates

From the dev-labs repository root using its pinned Node.js, point the checkers
at your own local project files. `PROJECT` below may refer to a disposable
directory containing a copy of the fictional data; no internet is required.

```sh
node packages/mcp-registry-manifest-check/cli.mjs "$PROJECT/server.json"
node packages/mcp-manifest-version-check/cli.mjs --lockstep-package-index 0 "$PROJECT/server.json" "$PROJECT/package.json"
node packages/mcp-readme-install-parity-check/cli.mjs "$PROJECT/README.md" "$PROJECT/server.json"
```

For a fixture that the three tools can all pass, save just the npm entry of
the host snippet into a JSON fence in `README.md` and pair it with these files:

`server.json`:

```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  "name": "invalid.sample/mcp-demo",
  "description": "Synthetic metadata exercise; not an installable MCP server.",
  "version": "1.2.3",
  "packages": [{
    "registryType": "npm",
    "identifier": "@sample-invalid/mcp-demo",
    "version": "1.2.3",
    "transport": {"type": "stdio"},
    "environmentVariables": [{"name":"DEMO_SECRET","isRequired":true,"isSecret":true}]
  }]
}
```

`package.json`:

```json
{"name":"@sample-invalid/mcp-demo","mcpName":"invalid.sample/mcp-demo","version":"1.2.3"}
```

For the Python alternative, the identifier is the PyPI project, and the
README pin uses `NAME==VERSION`; keep the entry point and packaged
ownership metadata aligned. For OCI, check the image repository and tag,
list the correct stdio runtime and arguments in the manifest, and confirm the
published label requirements before any optional human release. The Registry
does not accept the fictional image host above. See the
[upstream package requirements](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/official-registry-requirements.md).

Try a local negative check by changing only the README npm pin from
`1.2.3` to `1.2.4`. The README parity gate should then fail while the two
manifest-only gates are unchanged. A pinned README and sanitised metadata
are evidence about these files, not proof about a published listing.
