# npm-pack-list-check

Compare a saved [`npm pack --json` report](https://docs.npmjs.com/cli/pack/) to a local release-file contract. The checker reads only the two supplied JSON files; it does not create a package, execute a script, extract an archive, or check a registry.

```sh
node packages/npm-pack-list-check/cli.mjs packages/npm-pack-list-check/examples/saved-pack.json packages/npm-pack-list-check/examples/contract.json
```

Use Node.js 26.14.0 or a compatible Node 26 release. The report is an array with exactly one package object containing a `files` array of objects with a `path` string (other report metadata is ignored). For monorepos, supply separate saved reports per package. The contract is an object with a `required` array and optional `optional` and `forbidden` arrays. Each supplied list and the report allow at most 4,096 rows. Inputs are regular local UTF-8 files of up to 1 MiB each; symlink input files are not accepted.

Paths are literal, case-sensitive, slash-separated relative names, at most 512 UTF-16 code units, with nonempty segments. Dot segments, backslashes, colons and control characters are not accepted; no globbing or normalization is performed and no listed path is opened. A contract path can belong to only one list. A reported path absent from all lists is unexpected. Forbidden files are reported separately. The first valid occurrence decides membership; later occurrences are duplicates. Findings identify source rows with zero-based indexes and never print raw values.

Exit status: **0** clean, **1** missing/forbidden/unexpected/duplicate report findings, **2** invalid input or contract. A clean result attests only to the supplied file list and policy, not to installability, path contents, or artifact authenticity.

Run the CLI tests: `node --test packages/npm-pack-list-check/test/*.test.mjs`.
