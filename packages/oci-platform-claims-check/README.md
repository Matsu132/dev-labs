# OCI platform claims check

Compare a saved [OCI image index](https://github.com/opencontainers/image-spec/blob/main/image-index.md) (or Docker schema-2 manifest list) against an explicit platform list exported from release documentation.

```sh
node packages/oci-platform-claims-check/cli.mjs packages/oci-platform-claims-check/examples/index.json packages/oci-platform-claims-check/examples/claims.json
```

The second input is a JSON array of objects with `os`, `architecture` and optional `variant`. Tuples are literal, case-sensitive lowercase tokens (e.g. `linux/arm64/v8`); omitted variant matches omitted variant only. This is inventory parity, not host compatibility or full OCI schema validation. Ignore `os.version`, feature flags and other non-tuple fields on descriptors. The index and claim inputs must be UTF-8 JSON, regular non-symlink files up to 256 KiB each, with at most 512 entries each.

Only immediate OCI or Docker image-manifest descriptors with a complete known platform contribute tuples. As documented by [Docker BuildKit](https://docs.docker.com/build/metadata/attestations/attestation-storage/), an image descriptor explicitly marked as an attestation by its Docker annotation or attestation artifact type and with an `unknown/unknown` platform is excluded and counted. A bare `unknown/unknown`, unknown media type, artifact of unrecognized kind, contradictory attestation, or nested index is inconclusive. If any descriptor is inconclusive, unmatched claims are unconfirmed, not proven missing. No nested index, blob, digest or annotation reference is resolved.

Exit **0**: no findings; **1**: missing, unclaimed, duplicated or inconclusive platform evidence; **2**: invalid input. Output reports codes, counts and zero-based row numbers, never raw descriptor values. No Docker daemon, registry, network, unpacking or image execution is used or needed.
