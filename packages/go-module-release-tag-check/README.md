# Go module release tag check

Compare a saved `module` directive, physical module directory and proposed tag without running Go or Git. The [Go Modules Reference](https://go.dev/ref/mod#major-version-suffixes) disallows a slash-major suffix for v0/v1 and requires one for later majors. Its [tag mapping rules](https://go.dev/ref/mod#mapping-versions-to-commits) prefix submodule tags with the logical module subdirectory, excluding a matching major-version directory.

```sh
node packages/go-module-release-tag-check/cli.mjs packages/go-module-release-tag-check/examples/module.txt packages/go-module-release-tag-check/examples/profile.json
```

Provide only a `module` directive excerpt, not full go.mod: one basic unquoted or double-quoted literal path, with blank lines or line comments. The second input is JSON containing `repositoryModulePath` (the caller's known repository import-path prefix), `moduleDirectory` (physical repository-relative directory, `.` for root), and proposed `tag` (literal bare or submodule-prefixed tag without a ref prefix). For example, physical `tools/v2` with module suffix `/v2` uses a tag `tools/v2.1.0`, not `tools/v2/v2.1.0`. If the declared module is `example.invalid/repo/tools/v2/v2`, the logical submodule is instead `tools/v2`; its tag is `tools/v2/v2.1.0` whether the physical directory is `tools/v2` or `tools/v2/v2`.

This is an intentionally narrow profile: dotted host prefix, bounded slash-separated ASCII path, and full v-prefixed semver tags with optional ordinary prerelease. Alternate domain conventions such as `gopkg.in`, [Go pseudo-versions](https://go.dev/ref/mod#pseudo-versions) (including non-abbreviated revision identifiers), build metadata, historical incompatible versions and abbreviated tags are unsupported, never silently accepted. Both the `module` path and `repositoryModulePath` use the [Go module path element rules](https://go.dev/ref/mod#module-paths-and-versions), separate from directory and tag validation. Submodule tag prefixes must also satisfy [Git reference naming](https://git-scm.com/docs/git-check-ref-format#_description). Path identity, slash-major suffix and tag-prefix findings are separate. The tool does not inspect actual repository structure, prefixes, refs, DNS, source, release state, or package availability.

Inputs are explicitly supplied local regular UTF-8 files up to 64 KiB each; symlinks and duplicate JSON keys are rejected. Exit **0**: matched; **1**: unmatched or out-of-profile evidence; **2**: malformed input. Reports contain only fixed codes and a layout category, not paths or tags.
