# Agent Skill version drift

Compare saved synthetic content fingerprints and optional version labels. The [Agent Skills metadata specification](https://agentskills.io/specification#metadata-field) allows arbitrary string metadata and illustrates an optional version. This CLI neither imposes a version scheme nor knows about publishing.

```sh
npm test
node src/cli.mjs examples/before.json examples/after.json
```

Supply two regular UTF-8 JSON snapshot files, at most 8 KiB each: `{"contentFingerprint":"<64 lowercase hexadecimal characters>","version":"optional label"}`. Use the same caller-controlled fingerprint method and resource selection on both sides. The fingerprint should represent the instructional body plus only explicitly selected resource content, excluding the version field itself. The CLI accepts already calculated fingerprints as opaque strings; it does not hash, inspect a skill, open referenced paths, or accept raw content. The samples contain synthetic placeholder fingerprints.

A present version is a nonblank string of at most 128 Unicode code points with no ASCII control characters. An omitted version on either side yields `NOT_APPLICABLE`. Otherwise exact string comparisons give `UNCHANGED`, `CONTENT_CHANGED_ONLY`, `VERSION_CHANGED_ONLY`, or `BOTH_CHANGED`. It does not compare SemVer order, infer a release, or decide whether an update is required. A classification is a valid exit 0 result; exit 2 means invalid arguments or snapshot. Reports never print versions, fingerprints or paths. No dependencies, scanning, models or network requests.
