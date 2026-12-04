# Agent Skill byte profile check

A local byte-level report for one explicitly supplied synthetic `SKILL.md`. [YAML 1.2.2's line-break definitions](https://yaml.org/spec/1.2.2/#54-line-break-characters) distinguish LF, CRLF and CR and explain YAML's own normalization. This tool does not normalize bytes, parse YAML or Markdown, or declare that local profile findings are invalid YAML.

```sh
node packages/agent-skill-byte-profile-check/check.mjs packages/agent-skill-byte-profile-check/fixtures/SKILL.md
node --test packages/agent-skill-byte-profile-check/test/check.test.mjs
```

Node 26.14.0, an explicit regular file (max 128 KiB), no stdin or traversal. Only ASCII newline patterns are counted, including in malformed byte streams; each CRLF counts once, not also as CR or LF. LF, CRLF, lone CR, mixed and no separators are distinguished. UTF-8 validity is checked without converting the bytes into text. A UTF-8 BOM is recognized only at the start. Uniform CRLF and a leading UTF-8 BOM are informational, not failures. Exit 0 is a clean local report; exit 1 indicates malformed UTF-8, mixed separators or lone CR; exit 2 means invalid usage or file read/size. No content, path, or snippets are printed, and the tool does not write files, scan for Skills or start a host.
