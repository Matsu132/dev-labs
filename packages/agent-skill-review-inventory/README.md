# Agent Skill Review Inventory

Statically inventory review indicators in a local skill folder before deciding whether to install it. This complements the Agent Skill specification linter: it does not check frontmatter conformance or ordinary Markdown link existence. It does not run the skill, execute scripts, resolve URLs, follow symlinks, send data, or certify safety.

```sh
node packages/agent-skill-review-inventory/cli.mjs packages/agent-skill-review-inventory/fixtures/benign
```

Use the repository's pinned Node.js 26. Give one fixed local snapshot directory with a regular `SKILL.md`; don't mutate it during the check. The inventory scans `SKILL.md` and regular text under `scripts/`. It inventories executable permission bits and common script/executable extensions under `scripts/` without deciding whether they are safe. The walk never traverses symbolic links; those with targets lexically outside the input tree are separate high-review indicators.

Rule set `1` reports credential-store requests, external transmission requests, confirmation removal, and generic process requests only for direct imperative lines (optionally prefixed as Markdown list items). Fixed rules also report URL-shaped endpoint presence and a small set of process/network API tokens in script text. This is heuristic, context-insensitive inventory: comments, fixtures, and examples can match, and indirect requests, computed endpoints, or unsupported languages can be missed. Inspect each finding manually and use the repository's [network-security-review checklist](../../skills/network-security-review/SKILL.md) for a broader assessment.

Default reports contain only stable rule/finding codes, severity labels, portable skill-relative file names and source line numbers. They omit hostnames, full URLs, link targets, commands, matched lines and values.

For a private local review, pass `--show-hostnames` before the directory to add sorted, unique hostnames to endpoint findings. This uses URL parsing only, not DNS or outbound requests. User info, ports, paths, queries, and fragments are never printed. The opt-in output may still reveal internal hostnames; keep the flag off for shared reports and CI logs. At most 16 hostnames are listed per line; truncation emits a coverage finding. URL candidates over 2 KiB or outside the supported URL syntax retain an endpoint-presence finding. Files over 64 KiB, non-UTF-8 or otherwise unreadable files are reported as uninspected. The inventory is bounded to 256 directory entries, depth 12, 512 KiB of scanned text and 1,024 findings; incomplete walks are reported.

Exit codes: **0** for no findings in this limited profile, **1** for findings or incomplete coverage, **2** for invalid arguments or an unusable skill directory.
