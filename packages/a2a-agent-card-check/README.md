# A2A Agent Card Check

Check a saved Agent Card offline before handing it to another team or client. The two supported camelCase JSON profiles follow the [A2A 0.3 Agent Card structure](https://a2a-protocol.org/v0.3.0/specification/#55-agentcard-object-structure) and the [A2A 1.0 Agent Card changes](https://a2a-protocol.org/latest/whats-new-v1/#agentcard-object). Use the repository's pinned Node.js 26.

```sh
node packages/a2a-agent-card-check/cli.mjs packages/a2a-agent-card-check/fixtures/0.3.json
node packages/a2a-agent-card-check/cli.mjs packages/a2a-agent-card-check/fixtures/1.0.json
```

The checker detects 1.0 by `supportedInterfaces` and detects 0.3 by `protocolVersion`, `preferredTransport`, or `url` at the top level. It defaults to 1.0 when none of those fields exist. Use `--profile 0.3` or `--profile 1.0` to select a profile explicitly for incomplete fixtures. The agent's own `version` does not determine the protocol.

The bounded profile checks required top-level fields; nonempty, unique kebab-case skill IDs; absolute HTTPS endpoints other than the well-known Agent Card path; declared boolean capability fields; defined security-scheme references at card and skill level; and MIME-type-shaped default input/output modes. The HTTPS and well-known-path rules are local checks, not proof of transport reachability. Use `--allow-local-http` only for local development with localhost or loopback. Capability extensions remain legal arrays and are not interpreted. Security schemes are checked for references, not authenticated or evaluated. A 1.0 interface may advertise 1.0 or 0.3 compatibility.

Input must be one regular UTF-8 JSON object file up to 256 KiB. Inspected arrays are limited to 256 items each. This is a bounded metadata profile, not a complete schema validator: it does not verify media-type registration, binding implementations, signatures, extension payloads, or networking. Reports contain only stable codes and static field paths with array indexes; values and dynamic security-scheme names are never shown.

Exit status: **0** for no findings, **1** for findings, **2** for invalid input or arguments.
