# MCP Fixture Migration Check

Offline inventory of selected removed or deprecated 2025-era MCP features in
local, explicitly selected synthetic fixtures. It does not connect to a
server, perform authentication, rewrite files, replay traffic or validate full
2026-07-28 conformance.

## Run

Use Node.js 26 LTS (26.14.0 or later in the 26.x line). No install is needed.

```sh
node bin/check.mjs --catalog examples/before/catalog.json --trace examples/before/trace.json --auth examples/before/auth.json
node bin/check.mjs --catalog examples/after/catalog.json --trace examples/after/trace.json --auth examples/after/auth.json
node --test
```

Arguments can be repeated or omitted by kind, up to 12 local JSON files in
one run. Reports contain only the zero-based fixture position in argument
order and a fixed code, at most once per code per fixture. Inputs must be
regular UTF-8 files no larger than 256 KiB. Exit 0 means no findings, exit 1
means migration findings, and exit 2 means invalid arguments or a fixture
could not be checked. A clean scan is not a compatibility guarantee.

- **Catalog:** an object with catalog arrays, an explicit transport name or
  a capabilities object. Check direct `roots`, `sampling` and `logging`
  declarations and the transport names `sse` or `http+sse`.
- **Trace:** an object with up to 1,000 saved `messages` entries. A message
  holds an explicit method name, result/error envelope or a synthetic
  `headers` object with at most 64 keys. Inspect only top-level method and
  header names; application payloads are not scanned. Match the removed
  handshake and session header, and legacy logging methods.
- **Auth:** an OAuth Authorization Server Metadata-shaped object. Inspect
  `issuer`, `client_id_metadata_document_supported` and the optional
  `registration_endpoint`. A registration endpoint is evidence of DCR
  advertisement, not evidence that a client still uses it. Do not include
  tokens, production headers, credentials, browser captures or live URLs.

References: [MCP 2026-07-28 changelog](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/changelog.mdx) distinguishes removals and deprecations; [MCP Client Registration](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/basic/authorization/client-registration.mdx) explains that DCR is deprecated but can still be a compatibility fallback.
