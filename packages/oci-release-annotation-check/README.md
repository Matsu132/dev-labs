# OCI release annotation check

Compare the three predefined [OCI release annotations](https://github.com/opencontainers/image-spec/blob/main/annotations.md) for version, source and revision with separately saved expected release information.

```sh
node packages/oci-release-annotation-check/cli.mjs packages/oci-release-annotation-check/examples/index.json packages/oci-release-annotation-check/examples/expectations.json
```

Supply a saved OCI schema-version-2 image manifest or index and an expectation object with `scope` and `expected` (nonempty strings for `version`, `source` and `revision`). Select `manifest` or `index` to check that document's top-level annotations. Select `platform-descriptors` and provide an explicit `platforms` array to compare annotations on immediate OCI image descriptors in the saved index. Platform tuples use literal lowercase `os`, `architecture` and optional `variant`; a missing variant is not a wildcard. No reference is followed to the child manifest. A descriptor and an image manifest have separate annotation maps.

Values are compared literally without fetching or canonicalizing source URLs. Missing, wrong-scope, mismatched and divergent platform evidence have distinct codes. A scope hint is only reported when the **expected** value appears on the adjacent index/descriptor level but is absent from the requested level; it is not a fallback. Missing and ambiguous platform matches are distinct. This release convention requires all three keys in the selected scope, even though OCI itself makes annotations optional. Unknown extensions, non-image descriptors, recognized attestation descriptors, and unlabelled platform descriptors cannot establish platform parity.

Inputs are regular local UTF-8 JSON files, up to 256 KiB each, with at most 512 descriptors, 128 expected platforms and 64 JSON levels. Duplicate keys and symlink input files are rejected. Exit **0**: matched in scope; **1**: findings; **2**: malformed input. Reports contain fixed field labels and zero-based indexes only. This does not read blobs, connect to a registry, start images, verify signatures, or establish provenance.
