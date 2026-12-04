# Agent Skill path case compatibility

Detect likely sibling naming problems in a saved synthetic directory listing. [Microsoft's case-sensitivity guide](https://learn.microsoft.com/en-us/windows/wsl/case-sensitivity) documents differing filename case behavior. This is a deliberately simple ASCII fold, not a simulation of a particular host, filesystem, archive, or locale.

```sh
npm test
node src/cli.mjs examples/clean.json
```

Pass one JSON object with an `entries` array of `{"path":"references/Guide.md","kind":"file"}` records. Use `kind:"directory"` to include empty directories; parents of entries are inferred as directories. Slash-separated relative paths are explicit metadata, never filesystem targets. Exact repeats of the same kind/name are coalesced. There are no wildcard, Unicode normalization, locale-based casing, Windows reserved-name, or metadata-name checks.

Within each exactly spelled parent, ASCII A–Z fold to a–z. Sibling files get `FILE_CASE_COLLISION`, sibling directories get `DIRECTORY_CASE_COLLISION`, and a file and directory claiming the same folded name get `FILE_DIRECTORY_COLLISION` (including exact spelling). Different directories and case differences outside ASCII are allowed. A directory alias is reported at its sibling collision; descendants in separately spelled directories are not re-compared or merged.

Output is stable codes, zero-based input row/segment position, and first conflicting input row, never names or paths. Exit 0 clean, 1 collision findings, 2 invalid fixture/invocation. Input is a regular local UTF-8 JSON file up to 256 KiB and 2,000 entries, with 512 UTF-16 units and up to 64 nonempty, non-dot, relative components per path. No scanning listed files, host probing, network, dependencies, or file changes.
