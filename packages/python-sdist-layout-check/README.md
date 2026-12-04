# Python sdist layout check

Cross-check a saved source-distribution filename, member list and `PKG-INFO` identity. The [PyPA sdist format](https://packaging.python.org/en/latest/specifications/source-distribution-format/) specifies one `{name}-{version}` root, with `pyproject.toml` and `PKG-INFO`, and corresponding name/version in the filename and metadata.

```sh
node packages/python-sdist-layout-check/cli.mjs packages/python-sdist-layout-check/examples/snapshot.json packages/python-sdist-layout-check/examples/PKG-INFO
```

Supply a saved snapshot such as `{"format":"modern","filename":"sample_mcp-1.0.tar.gz","members":[{"path":"sample_mcp-1.0/PKG-INFO","kind":"file"}]}` and the saved `PKG-INFO` of that distribution. Member paths are literal relative slash paths; directory markers can have a trailing slash. The checker does not open any of them. A caller-declared `legacy` format returns `not-applicable` after basic inventory validation; an unsupported modern version is not treated as legacy.

This narrow profile normalizes the metadata's ASCII project name to lowercase, using one underscore for each run of separators, and accepts plain numeric dotted release versions with literal equality. It does not canonicalize the rest of PEP 440 (for example, epochs and release candidates). It checks only `Metadata-Version` (2.2+ within major 2), `Name`, and `Version` in the first header block, not other fields or file contents.

Inputs must be regular local UTF-8 files up to 256 KiB each, with at most 8,192 members. Symlink input files and duplicate JSON keys are rejected. Outputs are fixed codes, indexes and known required filenames. Exit **0**: matched or explicitly not applicable; **1**: parity findings; **2**: malformed/unsupported input. No wheel logic, archive extraction, package reading, build, install or network.
