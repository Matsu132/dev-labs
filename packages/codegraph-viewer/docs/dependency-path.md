# Explain a dependency path

After building Codegraph Viewer, run the separate offline command with two
exact, slash-separated file paths relative to the scan root (no `./` prefix):

```sh
node dist/dependency-path.js /path/to/project src/from.ts src/to.ts 6
```

The JSON report contains `from`, `to`, `maxDepth`, and `path`. The path is a
single shortest chain from importer to imported file, including both endpoints.
When routes tie, the lexically first sequence of relative paths wins. Type-only
and unresolved edges are not followed. A file has a zero-hop path to itself.
The optional depth is an integer from 1 to 16 edges (default 4).

A valid query exits 0. If there is no path **within the selected depth**,
`path` is `null`; that does not rule out a longer dependency chain. An
unknown file, invalid input, or a report exceeding 16 KiB exits 1 without a
partial report. No source content is printed and existing CLI modes are
unchanged. The result describes static imports, not runtime calls.
