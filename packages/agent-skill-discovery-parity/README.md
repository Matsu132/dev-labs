# Agent Skill discovery catalog parity

Compare saved synthetic discovery metadata against saved normalized authored frontmatter. The [Agent Skills catalog integration guide](https://agentskills.io/client-implementation/adding-skills-support#building-the-skill-catalog) uses skill names and descriptions in the initial discovery catalog. This checker measures exact parity, not routing behavior or the correctness of deliberately shortened/filtered catalogs.

```sh
npm test
node src/cli.mjs examples/authored.json examples/catalog.json
```

Each explicit local JSON input has shape `{"skills":[{"key":"local-sample","name":"sample-skill","description":"Synthetic example."}]}`. Supply normalized authored metadata in the first file and displayed discovery metadata for the same intended full set in the second. The caller supplies unique stable keys, independent of name and without file paths. Case-sensitive keys pair one-to-one irrespective of array order; comparison of name and description is exact, including whitespace. Duplicate keys in either file are invalid. Repeated names with different keys are not checked for collisions or precedence.

`MISSING_CATALOG_ROW` and `MISSING_AUTHORED_ROW` distinguish which side omitted a key. `NAME_MISMATCH` and `DESCRIPTION_MISMATCH` flag paired drift separately. Only the paired count, stable codes and zero-based source indexes (null when absent) are emitted. No keys, names, descriptions, paths, other metadata or underlying errors are printed.

Exit 0 clean, 1 drift, 2 invalid arguments or fixture. Up to 1,000 rows and 512 KiB per regular UTF-8 file, keys 1–128 portable ASCII characters, portable skill names 1–64 lowercase characters, and nonblank descriptions up to 1,024 Unicode code points. No ambient discovery, SKILL.md parsing, execution, network, dependency installation, or registry access.
