# Saved Node test rerun state summary

Summarize one saved state file for Node **26.14.0** without running tests. The [test runner documentation](https://nodejs.org/api/test.html#rerunning-failed-tests) explains how previous passes are replayed. This tool uses the versioned [state writer](https://github.com/nodejs/node/blob/v26.14.0/lib/internal/test_runner/reporter/rerun.js) and [matching implementation](https://github.com/nodejs/node/blob/v26.14.0/lib/internal/test_runner/test.js) as the format reference; Node's internal format is not assumed stable across versions. The state itself does not record a runtime version, so supply a file whose producer version is known.

```sh
node packages/node-test-rerun-state-check/check.mjs packages/node-test-rerun-state-check/examples/state.json
node --test packages/node-test-rerun-state-check/test/check.test.mjs
```

Supply one explicit regular UTF-8 JSON file (up to 512 KiB), optionally followed by a same-size bounded observations file. State is a zero-based attempt array of pass maps, limited to 32 snapshots and 4,096 total map entries. Keys identify file/line/column, optionally with a disambiguator; each record has a test name and zero-based `passed_on_attempt`. Children are not counted independently. The summary counts prior-pass entries replayable by their persisted identifiers, first-run or later-run pass entries recorded in the final snapshot, and historical-only identifiers. A later pass does not prove that the entry failed earlier: it may be new, previously unselected, or moved. A changed position is a different key even if the name looks the same.

The optional observations file is an array of up to 4,096 caller-supplied `{"id":"relative.test.js:10:2","outcome":"failed"}` or `unknown` entries for that same last run, not a Node artifact. Only use `failed` with separately observed failure evidence. A failed observation that conflicts with a latest pass record is reported as conflicting evidence. Missing keys are not failures. All reports keep suite coverage indeterminate because pass records and optional failure observations are not proof of full-suite success.

Outputs contain only counts, fixed codes, input-role labels, and one-based diagnostic positions. Exit 0 means parsed without explicit failures/conflicts, not a green suite; 1 means observed failure or conflict; 2 means invalid input. No raw names, paths, child data, execution, network, or writes.
