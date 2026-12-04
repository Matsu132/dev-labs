# Cargo binary profile check

Compare a documented launch profile with saved [Cargo metadata format 1](https://doc.rust-lang.org/cargo/commands/cargo-metadata.html). In Cargo, a target may be an executable example even when `crate_types` contains `bin`; the `kind` field identifies the ordinary binary target. Cargo's [required-features](https://doc.rust-lang.org/cargo/reference/cargo-targets.html#the-required-features-field) lists features required to build that target.

```sh
node packages/cargo-binary-profile-check/cli.mjs packages/cargo-binary-profile-check/examples/metadata.json packages/cargo-binary-profile-check/examples/launch.json
```

Supply a saved format-version-1 JSON object and `{"package":{"name":"…","version":"…"},"binary":"…","effectiveFeatures":["…"]}`. Comparison is literal and case-sensitive. Package name *and* version must match exactly; more than one matching package or binary is ambiguous. An example sharing a binary name is not itself a binary and does not replace an existing ordinary binary. Omitted target `required-features` means no requirements. Set `effectiveFeatures` only when the already-effective list is known: an explicit empty list means none, while omission or null means unknown. The checker does not derive features from default features, CLI flags, workspace settings, dependencies or the saved resolution graph.

Each input must be a local regular UTF-8 JSON file up to 1 MiB, with at most 1,024 packages, 512 targets for the chosen package, 256 features per list and 64 JSON levels. Duplicate JSON keys and symlink input files are rejected. Exit **0** means the selected bin and feature evidence matched; **1** means missing, wrong target kind, missing feature or unconfirmed evidence; **2** means malformed input. Output contains only fixed codes, counts and zero-based indexes, not target paths, commands or features. It never invokes Cargo, opens manifest/source paths, resolves dependencies, or validates installation or runtime behavior.
