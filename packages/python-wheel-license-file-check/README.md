# Python wheel License-File check

Compare saved wheel metadata with a saved inventory. The [PyPA wheel format](https://packaging.python.org/en/latest/specifications/binary-distribution-format/#the-dist-info-licenses-directory) requires the [License-File headers introduced in core metadata 2.4](https://packaging.python.org/en/latest/specifications/core-metadata/#license-file-multiple-use) to have corresponding files under that wheel's `.dist-info/licenses/` directory, preserving declared relative subpaths.

```sh
node packages/python-wheel-license-file-check/cli.mjs packages/python-wheel-license-file-check/examples/METADATA packages/python-wheel-license-file-check/examples/members.json
```

Supply the text of saved `METADATA` and an explicit JSON inventory `{"metadataPath":"name-version.dist-info/METADATA","members":[{"path":"…","kind":"file"}]}`. The saved metadata member must appear exactly once as a regular file in that inventory. For each declaration, the checker compares a case-sensitive, literal, slash-separated relative path (including trailing spaces) under `licenses/`. Directory rows may have a trailing slash; directories and symbolic links are never accepted as a matching license file. Duplicate declarations and duplicate inventory entries for a declared path are distinct findings.

The parser reads only the header block, recognizes case-insensitive header names and both LF and CRLF, and requires selected headers on a single physical line. Metadata older than 2.4 and current metadata with no License-File declarations return `not-applicable` with a reason instead of `matched`. A metadata major version above 2 is unsupported and cannot yield a match, even when no license declarations are present. Other headers and the description body do not participate in this check.

Inputs are local UTF-8 regular files up to 256 KiB each; symlink input files and duplicate JSON properties are rejected. The supported profile limits inventory to 8,192 members, paths to 1,024 UTF-16 units, and the header to 4,096 physical lines and 2,048 units per line. Exit **0**: matched or not applicable; **1**: path, missing, type or duplicate findings; **2**: malformed/unsupported input. The report includes codes, counts, one-based header lines and zero-based inventory indexes; it never shows paths or file contents. The checker does not open wheels, verify that the inventory or metadata is authentic, read any license text, or make legal/compliance claims.
