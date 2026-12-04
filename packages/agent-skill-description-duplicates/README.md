# Agent Skill description duplicates

Compare only literal descriptions in a bounded saved synthetic list. The [Agent Skills description guide](https://agentskills.io/skill-creation/optimizing-descriptions) explains why descriptions matter for discovery. This checker highlights identical text across differently named skills for editorial review; it never predicts selection or runs, downloads, or edits a skill.

```sh
npm test
node src/cli.mjs examples/clean.json
```

Input is one regular local UTF-8 JSON file (512 KiB max), shaped as `{"skills":[{"name":"sample","description":"Describe a synthetic sample."}]}`, with at most 1,000 entries. Names use lowercase letters/digits and single hyphen separators, up to 64 characters. Descriptions are nonblank strings up to 1,024 Unicode code points.

One finding per row at most: `EXACT_DESCRIPTION_MATCH` means the decoded description string is identical on a row with a different name. `NORMALIZED_DESCRIPTION_MATCH` means no exact counterpart with a different name, but a match after trimming, replacing consecutive ECMAScript whitespace with a single space, and lowercasing by ECMAScript's default Unicode mapping. No normalizing punctuation, Unicode composition, similarity, edit distance, or word overlap. Same-name repetition alone is not a finding.

Output contains only codes and zero-based source row positions. Exit 0 clean, 1 matches, 2 invalid arguments or fixture. No raw names/descriptions, path output, network, models, or dependencies.
