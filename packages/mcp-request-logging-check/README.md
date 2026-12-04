# Saved MCP request-scoped logging check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Supply synthetic metadata only. The [dated MCP logging contract](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/logging) deprecates Logging; this checker is for maintaining old implementations on the newer protocol, not adding Logging to a new server.

```json
{"version":"2026-07-28","rows":[{"type":"request","logLevel":"notice"},{"type":"notification","requestIndex":0,"stream":"response","streamRequestIndex":0,"level":"warning"},{"type":"complete","requestIndex":0}]}
```

For an inert fixture, model required metadata with request rows (`logLevel` from the optional reserved request `_meta` key), notification rows (`level` only, not message contents), and terminal response rows. Integer indexes refer to zero-based prior request positions. Notification `requestIndex` is the expected association from fixture authors, not a wire field; `streamRequestIndex` is the observed owner of a `response` stream. For a `subscription` or `other` stream omit `streamRequestIndex`. The checker does not parse a raw protocol trace or infer routing from timestamps.

Checks unknown association, wrong stream, notification after completion, absence of opt-in, and levels below the requested severity (debug, info, notice, warning, error, critical, alert, emergency). A request need not receive any logs. Older published protocol revisions return a legacy-skip status and their rows are not interpreted. No request IDs, payload keys, log values, or messages should be present; the supported revision rejects keys outside the documented row shapes. Findings contain only fixed codes and row indexes.

Limits: 256 KiB UTF-8 JSON, 2048 rows. Exit 0 no findings or legacy skip, 1 findings, 2 malformed input/unsupported version. No API, network or dependencies. Tests: `node --test`.
