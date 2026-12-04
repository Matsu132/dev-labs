---
name: npm-peer-compatibility-runbook
description: Document supported npm host versions and optional peer integrations. Use when reviewing a plugin's peerDependencies and preparing a compatibility matrix from synthetic or already verified evidence.
---

# Document npm host compatibility

Work from approved evidence or inert synthetic manifests. Do not install, publish, resolve a dependency tree, change actual manifests, override dependency constraints, or treat a declared range as proof of runtime behavior.

1. **Identify the relationship.** Use a peer range when a plugin integrates with an independently selected host. Use a normal dependency to describe a package the plugin itself needs as an implementation dependency. Do not mark the primary host optional just to avoid a version conflict.
2. **Declare the tested range.** Translate only supported version intervals to a range broad enough for compatible releases, with a separate interval for each supported major if needed. Record lower bounds and gaps explicitly. Confirm that the documented supported versions fall inside the range and the unsupported boundary falls outside. Do not claim every version was tested merely because it matches.
3. **Distinguish an optional integration.** If the plugin's baseline works without one peer, keep that peer's compatibility range under `peerDependencies` and mark the same name `optional: true` under `peerDependenciesMeta`. npm does not auto-install that optional peer. If it is present, the declared range still describes supported versions; absence and an incompatible installed peer are not equivalent.
4. **Publish no changes here.** Record host version, optional peer presence, range decision, evidence, and any compatibility not tested. Compare an explicit unsupported version and an absent optional integration. Leave unresolved evidence visible and stop without changing dependency configuration.

See the [synthetic example](example.md) and [inert example manifest](example.package.json). Primary references: [npm peerDependencies and peerDependenciesMeta](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#peerdependencies) and [npm semver caret ranges](https://github.com/npm/node-semver#caret-ranges-123-025-004).
