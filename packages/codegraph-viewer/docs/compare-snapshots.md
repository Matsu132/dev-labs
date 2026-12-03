# Compare saved graph reports

After building Codegraph Viewer, compare two local JSON reports:

```sh
node dist/compare.js before.json after.json
```

Use reports generated with the same scan root and exclusions. The command prints
one JSON object containing `added` and `removed` arrays of directed
`{from,to}` file pairs, sorted by source then target. Type-only edges, parallel
runtime edges, source declarations and ordering do not affect the comparison.
The files are not modified and neither Git nor the source tree is accessed.

Each input must be a regular UTF-8 JSON report no larger than 8 MiB, with up to
500 uniquely indexed source files and 10,000 edges referring to those files.
The comparison validates node IDs and edge fields; it does not compare graph
metadata. An invalid input or output larger than 16 KiB exits 1 with a
diagnostic and no partial JSON. A successful comparison exits 0 even when
there are changes. This command does not replace the cycle-baseline CI gate.
