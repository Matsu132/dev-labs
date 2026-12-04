# Explain one Codegraph import

After building the Codegraph package, use the separate offline command:

```sh
node dist/import-resolution.js path/to/project src/main.ts 2
```

Choose an exact indexed file path relative to the scan root and a one-based
ordinal among the literal imports, exports, type imports and literal
`require`/dynamic import calls that the normal graph scanner considers.
Occurrences count even if they later collapse to the same graph edge. The
output includes a one-based line and UTF-16 column at the literal's opening
quote, the edge kind, and whether it is type-only.

`stage` describes the specifier form the graph scanner passed to its existing
resolver: relative, absolute, a bare specifier matching a configured alias
pattern, or another bare specifier. It does not claim which TypeScript
fallback or alias substitution won. `outcome` distinguishes successful
indexed resolution from an unmatched config pattern, a matching alias with
no indexed target, and forms that did not resolve within the snapshot.
Other bare imports may intentionally be outside the local graph.

For an unresolved relative import, the report distinguishes a lexical target
outside the source root, a target under a literal `--exclude-dir <path>`
provided to the command, and a target absent from the snapshot for an
unspecified reason. It does not probe the skipped or outside locations to
distinguish an existing file from a missing one. Repeat the exclusion option
up to 16 times. A resolved file is named only by its indexed relative path.
Neither raw specifiers, candidate paths, nor source are emitted.

The existing source and output bounds still apply. Missing selections and
graph failures exit 1 without JSON. A valid explanation, including a
non-resolution outcome, exits 0. This is not a replacement for TypeScript's
`traceResolution`: it does not evaluate configs, do a full TypeScript
project build, or read files beyond the bounded local graph snapshot.
