# MCP Client Config Check

Static shape lint for one explicitly provided **synthetic** MCP client config. The two examples use the shared `mcpServers` map found in project `.mcp.json` and [Claude Desktop's local configuration](https://py.sdk.modelcontextprotocol.io/get-started/real-host/). Other config fields are not an application-specific compatibility test.

From this package on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/project.mcp.json
npm run check -- examples/desktop-config.json
```

Exactly one of `command` or `url` must be present for each server entry. Optional declared `type` may be `stdio` for a command, or `http`, `streamable-http`, or `sse` for a URL. Remote URLs must use HTTPS. Literal HTTP loopback authorities `localhost`, `127.0.0.1` and `[::1]` with optional ports are accepted without resolution. Executable names such as `node` and absolute paths are accepted; relative filesystem commands such as `tools/start` are flagged. When present, `args` must contain only strings and `env` must map conventional variable keys to strings.

Potential literal secrets are a conservative heuristic: a key ending in `TOKEN`, `SECRET`, `PASSWORD`, `API_KEY` or `APIKEY` plus a value of at least 16 characters drawn from ASCII letters, numbers, dots, underscores, tildes and hyphens. This is not a complete secret scanner or provider validation. Only the key and server index are reported, never its value. Variables (including placeholder syntax) are not expanded.

Reports show stable codes and zero-based server indexes in source order, with no server name, command, arguments, URL, env value or file path. Duplicate server keys are recognized before the silently collapsed entry can be used for lint; ambiguous entries are not inspected further. Duplicate keys in other objects are malformed. Bounds: 1 MiB of regular UTF-8 JSON, depth 32, 4,096 JSON values, 128 server entries, 128 arguments and environment values per server, and 2,048 characters per argument/command/env value. Exit 0 means no findings, 1 means configuration findings and 2 means invalid or unsupported document input.

No clients are connected, subprocesses launched from configuration, commands checked for existence, or environment or user configuration files discovered.
