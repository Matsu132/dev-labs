# Saved MCP response correlation check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Use bounded synthetic JSON only. No service, target, socket, or capture is opened.

```json
{"version":"2026-07-28","rows":[{"direction":"client_to_server","message":{"jsonrpc":"2.0","id":"fixture","method":"tools/list"}},{"direction":"server_to_client","message":{"jsonrpc":"2.0","id":"fixture","result":{"resultType":"complete","tools":[]}}}]}
```

The [2026-07-28 base protocol](https://modelcontextprotocol.io/specification/2026-07-28/basic#requests) uses string or integer request IDs, requires replies to match the request, and forbids reusing an ID while its request is pending. This fixture profile accepts JavaScript safe integers to avoid precision collisions. Numeric and string IDs remain distinct. Reuse after a terminal response is allowed within one saved client/server timeline. Older revisions are not accepted; historical session reuse rules need their own profile. Interleave concurrent calls for one timeline only, not several independent channels.

Only correlate requests and response envelopes. Notifications are not requests. ID-less parse/invalid-request errors are allowed as uncorrelatable observations and never close a pending request; explicit null IDs are not supported. Success and error responses both complete their matched request, including the response that asks the client for another MRTR round. Unanswered requests at the end of a partial fixture are not a finding. Method/capability semantics, result discriminators and framing are not validated.

Limit: 256 KiB UTF-8 JSON, 2048 rows. Prints fixed codes and zero-based row indexes only. Exit 0 no findings, 1 findings, 2 invalid file, fixture container, or revision. Tests: `node --test`.
