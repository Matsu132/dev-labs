# Agent Skill saved host feature check

Compare two explicitly authored synthetic lists. The [Agent Skills compatibility field](https://agentskills.io/specification#compatibility-field) describes environment requirements as prose. This tool instead takes a separate explicit structured fixture; it never interprets that prose, discovers hosts, or promises that a real host can run a skill.

```sh
npm test
node src/cli.mjs examples/requirements.json examples/features.json
```

The first file has `{"requirements":[{"id":"text-lines","required":true}]}`; the second has `{"features":[{"id":"text-lines","available":true}]}`. IDs are exact, case-sensitive bounded portable ASCII strings; duplicates in either file are invalid. Each requirement has one outcome: `SUPPORTED` if the saved feature flag is true, `UNSUPPORTED` if false, or `UNRECORDED` if absent. `OPTIONAL` versus `REQUIRED` is a separate marker so the availability observation is not hidden. An unrelated host feature is ignored.

Only outcome labels and zero-based input positions are returned (null when a feature is unrecorded), never feature names, input values or file paths. `allRequiredSupported` distinguishes whether the given table affirmatively covered every required row; it is not an observed runtime result. Exit 0 means all required rows report supported (also when none required), 1 means at least one required row is unsupported/unrecorded, 2 means invalid input. Both input files must be regular local UTF-8 JSON, up to 256 KiB and 1,000 rows each. No network, execution, scanning, configuration, dependencies, or model calls.
