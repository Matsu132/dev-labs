# Planning checks for registered documentation examples

`scripts/plan-checks.mjs` accepts a local JSON list of changed repository paths; it prints recommendations, but never runs them. The registry is in the script and maps the exact test path or the fixture subtree of a known example to a fixed command. It does not execute, discover, or infer tests from supplied paths. README-only changes remain documentation-only; an unregistered example file still needs manual inspection.

```sh
printf '%s\n' '["docs/dec4-typescript-export-pattern-null/fixture/consumer.mjs"]' |
  node scripts/plan-checks.mjs -
```

When a registered example needs checks, the JSON includes `sampleChecks`, with an example ID, repository-root working directory, and fixed local test command. The status is `sample_checks` for example tests alone; package checks or unclassified paths still take their usual precedence. The field is omitted when no example test is selected.
