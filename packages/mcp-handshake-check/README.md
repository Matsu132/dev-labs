# Offline MCP handshake check

Checks saved **legacy MCP initialize handshakes**, without starting a server, making requests, reading credentials, or checking transport/authentication or full method schemas.

    node packages/mcp-handshake-check/cli.mjs packages/mcp-handshake-check/examples/valid.json
    node --test packages/mcp-handshake-check/test/*.test.mjs

Provide a single UTF-8 JSON object (maximum 256 KiB) with:

- `initializeRequest`: the client's JSON-RPC initialize request, including ID and params.
- `initializeResponse`: the successful server result envelope with the same ID.
- Optional `clientSupportedVersions`: a captured, complete nonempty list (up to 20). Both a nonempty offered version and a recognized negotiated handshake version must appear in it. When absent, a differing response version is not itself a finding.
- Optional `followUp`: up to 500 chronologically ordered records after the initialize response, each with `direction` (`client-to-server` or `server-to-client`) and `message` (JSON-RPC object). Supplying it asserts the capture should include the client initialized notification. Omit it for a pair-only capture.
- Optional `mode`: defaults to `legacy`. `stateless` explicitly reports out-of-scope, without applying legacy field rules.

The checker recognizes documented handshake revisions 2024-11-05, 2025-03-26, 2025-06-18 and 2025-11-25. Revision 2026-07-28 uses per-request versioning rather than the initialize lifecycle and is not validated as a handshake; a response claiming it reports `LIFECYCLE_UNSUPPORTED`. See the [legacy lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) and [modern versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning).

A request before the initialized marker is a diagnostic for normal-operation ordering (pings are exempt; server logging notifications are not requests). In a post-response capture, this also surfaces client requests sent between the response and its notification, as a capture-policy diagnostic rather than a separate protocol MUST. An absent or wrong-direction initialized notification is reported.

| Feature | Required declaration | Methods checked |
| --- | --- | --- |
| Tools | Server `tools` | Client list/call; server list change additionally requires `listChanged`. |
| Resources | Server `resources` | Client list/templates/read/subscribe/unsubscribe; subscribe, unsubscribe and server updated notifications require `subscribe`; server list change requires `listChanged`. |
| Prompts | Server `prompts` | Client list/get; server list change requires `listChanged`. |
| Logging | Server `logging` | Client setLevel; server log notifications. |
| Sampling | Client `sampling` | Server createMessage. Payload-level capabilities are not checked. |
| Elicitation | Client `elicitation` | Server create; introduced in 2025-06-18. Request modes are not checked. |

Unlisted methods are not used for capability checks. Reports contain stable codes and fixed logical paths only, never request IDs, names, versions, or payloads. Exit 0 means no findings, 1 means findings, and 2 means input or usage error.
