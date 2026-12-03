# MCP Upload Metadata Check

An offline policy check for synthetic proposal metadata. It opens only the
locally selected JSON fixture. It never opens files named in the metadata,
checks bytes or file signatures, scans malware, executes files, or uploads
anything. Do not use a clean result as proof of file content or safety.

```sh
node bin/check.mjs examples/boundary.json
node bin/check.mjs examples/mismatch.json
node --test
```

Use Node.js 26 LTS (26.14.0 or later within 26.x). No install is required.

The fixture is one UTF-8 JSON file up to 128 KiB, with a `policy` and at most
128 `uploads`. Define `allowedMimeTypes` (0–64 distinct types, case folded),
`maxFileBytes` and `maxTotalBytes` (nonnegative safe integers). Each upload
has a basename `name`, a declared `mimeType` and a declared `sizeBytes`
(nonnegative safe integer). No paths or file contents belong in this schema.
MIME parameters and wildcard declarations are unsupported.

Extension checking is a small convention table, not MIME inference: PDF,
PNG, JPEG/JPG, GIF, WebP, TXT, CSV, JSON and XLSX. Compare the final suffix
and declared MIME essence case-insensitively; if neither is recognized, only
the explicit MIME allowlist applies. File names used for duplicate detection
are compared exactly. Duplicate rows are counted toward total bytes; a name
reported with a different size from its first valid declaration is a conflict.
Missing/invalid sizes are independently flagged and not counted, so any
reported aggregate applies only to known sizes. Equal budgets pass.

Reports contain fixed codes, zero-based indexes (including the first
conflicting row where applicable), and known-size row count for a total
budget overrun; no names, raw sizes or MIME values are printed. Inspect your
local fixture to look up details. Exit 0 means no findings, 1 means metadata
findings, and 2 means invalid arguments, policy or fixture structure.

[MIME reference: IANA Media Types](https://www.iana.org/assignments/media-types/media-types.xhtml).
