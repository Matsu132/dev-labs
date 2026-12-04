# Offline MCP discovery check

Check a synthetic saved `2026-07-28` fixture in a regular local JSON file up to 256 KiB.

    node packages/mcp-discovery-check/cli.mjs packages/mcp-discovery-check/examples/direct.json
    node --test packages/mcp-discovery-check/test/*.test.mjs

Supply a successful `discovery` pair with `request` and `response`, an ordinary top-level `request`, or both. Discovery is optional for the client. Both kinds of requests declare the pinned version and client capabilities on that request. Discovery takes no non-metadata body parameters. IDs must be strings or safe integers (this JSON tool cannot exactly compare integers outside the JavaScript safe range). IDs from the pair are compared without coercion.

A successful discovery response has a complete result, supported versions including the pinned version (other nonempty version strings are permitted), server capabilities, and the required cache TTL and scope. Identity is recommended, not required; if present, `clientInfo` or `serverInfo` is validated in its metadata location for the required string name and version. Capability containers and selected known fields are checked; unknown capability keys are allowed. No full method or extension schemas, live server behavior, cache behavior, or legacy handshakes are checked.

Sources: [Discovery](https://modelcontextprotocol.io/specification/2026-07-28/server/discover), [Overview and metadata](https://modelcontextprotocol.io/specification/2026-07-28/basic#_meta), [Versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning), [version-specific schema](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/schema/2026-07-28/schema.ts).

Output contains only stable codes and logical field paths (reserved metadata keys use JSON Pointer escapes). No raw fixture values or file paths are printed. Exit 0 is clean, 1 means findings, 2 is an input/usage error. This checker makes no connections, invokes no tools, and never fetches schemas.
