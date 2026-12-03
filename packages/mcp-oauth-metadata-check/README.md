# MCP OAuth Metadata Check

Offline review for one explicitly saved JSON metadata document from an authorized synthetic fixture. It parses URL strings and compares identifiers; it never retrieves discovery/JWKS documents, requests tokens, authenticates, or contacts a service. It is not certification of an OAuth deployment or a replacement for the client's protocol checks.

## Use

Use Node 26.14.0 or the repository's supported newer Node 26 release. There are no package dependencies or build/install steps. Run from this package:

```sh
node bin/check.mjs authorization-server https://issuer.example.invalid examples/authorization-server.json
node bin/check.mjs protected-resource https://resource.example.invalid/mcp examples/protected-resource.json
node bin/check.mjs --require-jwks authorization-server https://issuer.example.invalid examples/invalid-authorization-server.json
npm test
```

Pass an independently known expected identifier and one local regular UTF-8 JSON file, at most 256 KiB. Do not supply real credentials, tokens, or secrets. The report only includes fixed codes, severity, and constant metadata field names. Exit 0 means no errors (warnings can remain), 1 means a findings report with at least one metadata error, and 2 means invalid invocation, input document, or expected identifier.

## Scope and profile

- Use exact string equality for the declared `issuer` or `resource` versus the expected identifier. A valid URL that differs only in a trailing slash still mismatches. The expected identifier is supplied by the reviewer, never inferred from the document.
- Check HTTPS and basic URL shape for the specific endpoint fields recognized by the package, plus saved JWKS and authorization-server issuer lists when present. Reject fragments and embedded credentials; issuer identifiers also reject queries. This is a bounded metadata check, not exhaustive validation of all RFC fields, protocol versions or discovery documents.
- [RFC 8414](https://www.rfc-editor.org/rfc/rfc8414.html#section-2) makes authorization-server `jwks_uri` optional. Absence is only a finding when you opt into the local `--require-jwks` review policy for authorization-server documents. This flag does not prove keys exist or validate signatures.
- The [MCP 2026-07-28 authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) deprecates Dynamic Client Registration but retains it for compatibility. An advertised `registration_endpoint` yields a warning, not a claim that the document is invalid. [RFC 9728](https://www.rfc-editor.org/rfc/rfc9728.html#section-3.3) defines exact resource identifier matching.
