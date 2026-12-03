# Run Catalog Lint in a local MCP client

`mcp-catalog-lint` can run over local standard input/output (stdio). It exposes one tool, `lint_catalog`, that checks the supplied JSON catalog. It does not connect to an existing MCP server or register a remote URL.

## Build once

Use Git and Node.js 26 LTS. From a terminal:

```sh
git clone https://github.com/Matsu132/dev-labs.git
cd dev-labs
npm ci --ignore-scripts
npm run build --workspace=mcp-catalog-lint
```

Installation requests packages over the network; the built linter does not use the network. Build from source rather than installing an npm package with a similar name.

## Register the local process

Use absolute paths to your Node binary and the built `packages/mcp-catalog-lint/dist/mcp.js`. Claude Desktop has a **Developer → Edit Config** control; see the [official local MCP guide](https://modelcontextprotocol.io/docs/develop/connect-local-servers). Add the entry to the existing `mcpServers` object without replacing other servers. Substitute the example paths, then restart the client.

macOS or Linux:

```json
{
  "mcpServers": {
    "dev-labs-catalog-lint": {
      "command": "/absolute/path/to/node",
      "args": [
        "/absolute/path/to/dev-labs/packages/mcp-catalog-lint/dist/mcp.js"
      ]
    }
  }
}
```

Windows (example locations only):

```json
{
  "mcpServers": {
    "dev-labs-catalog-lint": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\work\\dev-labs\\packages\\mcp-catalog-lint\\dist\\mcp.js"
      ]
    }
  }
}
```

For another client that supports local stdio, use the same executable and single argument with that client's configuration fields. The host's availability or plan is separate from the linter.

## Confirm the tool works

Call `lint_catalog` with this synthetic input:

```json
{"catalog":{"tools":[{"name":"hello","inputSchema":{"type":"object"}}]}}
```

The structured result should be `{"findings":[]}`. If the client does not list the tool, check that the build produced `dist/mcp.js`, that both paths are absolute, and that the client restarted. Avoid pasting real credentials or private tool descriptions into a chat.

For a local protocol check, run `npm run test:unit --workspace=mcp-catalog-lint` after building. The [stdio test](../packages/mcp-catalog-lint/test/mcp.test.mjs) launches the built entry point, discovers the tool, and verifies clean and invalid synthetic inputs. See also the [package README](../packages/mcp-catalog-lint/README.md).


## Check the installation artifact

On Linux or macOS after building, run `node packages/mcp-catalog-lint/test/packed-smoke.mjs` from the repository root. The Catalog Lint CI workflow runs the same check on the pinned Node release. It packs the checkout, confirms that the archive contains the declared executable, installs the local tarball into a temporary directory with lifecycle scripts disabled, then launches npm's installed executable. It initializes the server, lists `lint_catalog`, and calls it with synthetic input over local stdio.

npm may fetch existing runtime dependencies from the npm registry during installation. The stdio check does not contact a remote MCP server, exercise hosted Codex, publish a package, or perform a release.
