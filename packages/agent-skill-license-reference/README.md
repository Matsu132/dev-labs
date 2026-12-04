# Agent Skill declared license file check

The [Agent Skills format](https://agentskills.io/specification#license-field) permits a license name or a reference to a bundled license file. This optional offline command checks existence/type only. It does not read any license bytes, decide whether a license is valid, interpret prose, or make legal conclusions.

```sh
npm test
node src/cli.mjs examples/metadata.json examples/synthetic-skill
```

Supply an explicit local JSON projection of normalized metadata (`{"license":"LICENSE.txt"}` or `{}`) and one fixed local skill fixture directory. The metadata file is limited to 8 KiB of regular UTF-8 JSON; the string is limited to 512 UTF-16 units. A potential file reference is a single token with a conventional basename (LICENSE, LICENCE, COPYING, NOTICE, optionally suffixed), or a .txt/.md/.markdown/.rst/.license filename. It may be one portable ASCII relative name or up to 16 slash-separated components. Whitespace, absolute names, special components, nonportable names, and percent encoding are not resolved. URLs, standalone license names such as MIT/Apache-2.0, blank/absent values and free text are not file references, even if free text mentions a file. This is a conservative authoring convention, not a general parser for license expressions.

For a file reference, the CLI uses metadata-only checks from the supplied ordinary root through each path component. A symbolic link or other non-regular entry is not followed. It never enumerates a directory or opens the referenced file. Use only a stable local synthetic fixture, not a directory under concurrent edits. The only output is a fixed status: `LICENSE_FILE_PRESENT` and `NOT_A_FILE_REFERENCE` exit 0; `LICENSE_FILE_MISSING`, `LICENSE_FILE_NOT_REGULAR`, and `INVALID_LICENSE_FILE_REFERENCE` exit 1; malformed input exits 2 with `INVALID_FIXTURE`. No output paths, file contents, network, fees or dependencies.
