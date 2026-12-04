# npm export pack check

Compare selected literal [Node.js conditional exports](https://nodejs.org/api/packages.html#conditional-exports) against the file paths in a saved [npm pack JSON report](https://docs.npmjs.com/cli/pack/). Unlike a required-path checklist, the expected target comes from the package's export branch for each caller-supplied case.

```sh
node packages/npm-export-pack-check/cli.mjs packages/npm-export-pack-check/examples/package.json packages/npm-export-pack-check/examples/pack.json packages/npm-export-pack-check/examples/cases.json
```

Supply saved `package.json`, a single-package JSON pack report with a `files` array, and a JSON array of cases such as `{"subpath":".","conditions":["node","import"]}`. Use `.` or an exact literal `./subpath`. Conditions are explicit, case-sensitive, and not inferred from the current machine. Use either `import` or `require` in a case, not both; `default` always participates. Object key order in the manifest is preserved; a nested condition that doesn't select anything allows the parent to continue. A matching `null` is blocked, not a fallthrough. When an examined `default` selects before another enabled sibling key, the separate precedence notice records that fact without asserting the later branch would have selected a target.

This supports exact public subpaths, root shorthand, condition objects, literal package-relative paths and `null` only. An exact matching key outranks patterns, but absent exact keys alongside patterns, arrays, invalid/mixed maps and nonliteral targets are reported as unsupported rather than guessed. The check doesn't add extensions, read files in the artifact, execute packages, run npm, or model full Node/type/loader resolution.

Each input is a regular local UTF-8 file up to 256 KiB, with at most 4,096 saved files, 256 cases, 32 conditions per case and nesting limits. Symlink input files and duplicate JSON keys are rejected. Exit **0**: every selected target has a listed path and no notices; **1**: missing, blocked, unsupported, no match or default precedence notice; **2**: invalid input. Output has fixed status codes and case indexes, not filenames or targets.
