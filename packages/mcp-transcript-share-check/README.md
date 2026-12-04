# Transcript Share Check

Review a saved **synthetic** transcript before sharing. This is an offline pattern checklist, not secret verification, redaction, or a guarantee that a file is safe to publish. Never upload a transcript just to run this check. The marker example contains only an inert header and intentionally non-issued dummy labels.

From this package on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/clean.txt
npm run check -- examples/synthetic-markers.txt
```

Pass one explicit regular local UTF-8 plain-text file. For JSONL, use `node bin/check.mjs --jsonl path/to/synthetic.jsonl`; each physical line must contain one JSON object. JSONL mode checks decoded string values and known sensitive/authorization fields, not execution or capture semantics.

| Code | Review signal |
| --- | --- |
| `PRIVATE_KEY_HEADER` | A private-key block header only; the scanner does not parse key bodies. |
| `KEY_PREFIX_MARKER` | A token beginning with a documented familiar prefix (`sk-`, `ghp_`, `github_pat_`, `AKIA`). Prefixes alone do not establish authenticity. |
| `SENSITIVE_ASSIGNMENT` | A value assigned to an API-key, token, client-secret, password or secret-shaped field name. Names are matched case-insensitively. |
| `BEARER_HEADER` | A bearer marker in an Authorization header-shaped line or JSON field. |
| `URL_USERINFO` | An HTTP(S) string with a username and password-shaped user-info section. No URL is opened. |

Reports contain only codes and one-based physical line numbers. A code appears at most once per line. No fixture values, excerpts, fingerprints, paths or field names are emitted. Exit 0 is an explicit empty report, exit 1 means signals to inspect locally and exit 2 means invalid input. Malformed JSONL or duplicate object keys within a row return only the invalid line, not a partial scan; file-wide errors use a null line. Bounds: 4 MiB per file, 50,000 lines, 65,536 characters per line, and up to 4,096 values/depth 20 per JSONL row. No network, credentials verification, file rewriting or dependencies.
