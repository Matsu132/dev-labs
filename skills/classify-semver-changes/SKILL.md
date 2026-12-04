---
name: classify-semver-changes
description: Recommend a major, minor, or patch bump for an owned software change by comparing its documented public API with the last release. Treat initial development separately and provide compatibility evidence without publishing or tagging.
---

# Classify a change under Semantic Versioning

1. Identify the last released version and the project's versioning policy. Find the declared public API, including observable behaviors and compatibility promises that matter to callers. Do not infer a promise solely from an internal helper or a temporary implementation detail.
2. List the stable contracts affected by the proposed change. For each, run or reason through an existing supported caller using a local synthetic example: compare accepted arguments, the documented return value, and other guaranteed behavior. If the scope or compatibility evidence is uncertain, mark the bump as unresolved.
3. For a stable public API at `1.0.0` or later, recommend **patch** for a backward-compatible bug fix, **minor** for backward-compatible public functionality, and **major** when a public API change is incompatible. Deprecating a public API is a minor-version signal under SemVer, absent a breaking change; removing it is not the same as deprecating it. For a combined change, use the highest required bump and reset lower components as specified. This is a compatibility decision, not a measure of work size.
4. For `0.y.z`, the public API is not presumed stable by SemVer. Describe the compatibility impact anyway, then follow any explicit project policy for initial development; do not treat a particular minor/patch mapping as prescribed for all `0.y.z` releases. `1.0.0` defines the public API.
5. Record the public contract, sample caller, evidence, version before and suggested version after, and any uncertain assumptions. Do not tag, publish, or change dependency constraints.

See [the toy label formatter](example.md) and the [Semantic Versioning 2.0.0 specification](https://semver.org/).
