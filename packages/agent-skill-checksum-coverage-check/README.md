# Agent Skill saved checksum coverage check

[GoReleaser's checksum guidance](https://goreleaser.com/customization/package/checksum/) describes a companion manifest for distribution artifacts. This offline checker tests **coverage and syntax** only, within a small subset of [GNU Coreutils untagged checksum format](https://www.gnu.org/software/coreutils/manual/html_node/cksum-output-modes.html). It never accesses release assets or hashes a file.

```sh
node packages/agent-skill-checksum-coverage-check/check.mjs packages/agent-skill-checksum-coverage-check/fixtures/sample.json
node --test packages/agent-skill-checksum-coverage-check/test/check.test.mjs
```

Supply an explicit synthetic strict UTF-8 JSON manifest (128 KiB), with `schemaVersion: 1`, up to 512 unique `assets` (`name`, `inScope`), and up to 1024 `checksumLines` (each max 512 UTF-16 units). Use one saved physical record per string, without line terminators: 64 hexadecimal characters, a space, a space for text or an asterisk for binary, then a supported asset basename. Names match exactly and are case-sensitive. Supported basenames have 1–128 ASCII alphanumeric, space, underscore, dot or hyphen characters; start with a letter, digit or underscore, and do not end with a space. Directory paths, BSD `SHA256 (...)` and GNU escaped records are out of profile and cannot satisfy coverage. Declared out-of-scope assets also cannot satisfy in-scope requirements.

Outputs only fixed codes, statuses and zero-based ordinals, never digests or names. An in-scope repeated valid name produces a duplicate finding even when digests disagree; the first valid matching row supplies syntax coverage. Exit 0 means no findings; 1 missing, unexpected, duplicate or malformed; 2 invalid input. No binary reads, digest or signature verification, release work, publication or requests.
