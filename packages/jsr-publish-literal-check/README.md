# JSR publish literal check

Preview a narrowly defined file-selection profile for JSR or Deno using a saved configuration and a separate synthetic candidate list. The [JSR file-filtering guide](https://jsr.io/docs/publishing-packages#filtering-files) documents publication-only `publish.include` / `publish.exclude`, and shows negation in `publish.exclude` re-including paths from the root ignore file **without** an include list.

```sh
node packages/jsr-publish-literal-check/cli.mjs packages/jsr-publish-literal-check/examples/config.json packages/jsr-publish-literal-check/examples/fixture.json
```

The configuration is saved strict JSON. Choose one explicit `profile` (`jsr` or `deno`) and supply `files` containing `{"path":"dist/example.ts","gitignored":true}` records. The saved `gitignored` value is evidence supplied by the caller, not derived from any ignore file. Omission or null is unknown. Both profiles use only the documented common publication subset. Top-level filter keys, with or without `publish`, are marked unconfirmed; this checker does not infer whether another consumer applies them.

A literal rule matches its exact path or its slash-delimited descendants; a trailing slash limits a rule to descendants. `./` prefixes are accepted. An ordinary exclude takes a candidate out of an include scope. The documented `!literal` exclude rule can re-include a saved ignored candidate without a publish include list. Overlapping positive/negative rules, explicit empty include lists, candidate ignore/include overlaps, negation mixed with include, glob syntax and other unsupported patterns are left unconfirmed rather than using inferred precedence. This profile does not enumerate implicit registry filters or claim a complete publish set.

Use local regular UTF-8 JSON up to 256 KiB each, at most 4,096 candidates, 256 rules in each list and 64 nested levels. Duplicate input JSON keys and paths, and symlink input files, are rejected. Exit **0**: each supplied candidate classified (normal excluded rows are not errors); **1**: unconfirmed; **2**: malformed input. Output uses fixed codes, a scope label and zero-based indexes, not paths or rules. No JSR/Deno/Git, filesystem traversal, upload, connection or packaging is performed.
