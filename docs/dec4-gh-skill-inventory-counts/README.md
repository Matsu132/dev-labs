# Count skill placements separately from observed host labels

The [GitHub CLI list manual](https://cli.github.com/manual/gh_skill_list) exposes `skillName`, `scope`, `path`, and `agentHosts`; the [install manual](https://cli.github.com/manual/gh_skill_install) documents shared project directories. This synthetic projection deduplicates observed placement rows by exact scope and exact saved path. It deliberately does not resolve paths, infer a host from a path, or require that the same name across scopes means one installation.

The result reports placement counts by scope, distinct host labels across recognized rows, and records needing follow-up. A host can appear at multiple placements. Host-label counts are not proof of activation, access, or precedence. Future host labels are retained as opaque labels, while unknown scopes and incomplete rows are deferred. No real path, source URL, or host label is emitted in the summary.

```sh
node --test docs/dec4-gh-skill-inventory-counts/check.test.mjs
```

This exercise reads only the supplied synthetic JSON, never an actual home folder. It does not install, enumerate or execute any skill.
