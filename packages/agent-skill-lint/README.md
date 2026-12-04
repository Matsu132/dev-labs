# agent-skill-lint

Offline TypeScript developer utility for linting one Agent Skill folder against the open [Agent Skills specification](https://agentskills.io/specification). Unlike hosted skill registries or running an agent, it reads only the local folder: no model calls, no network access, no telemetry. It checks the specification's structural rules; it cannot judge whether a skill's instructions are good.

## Usage

Node.js 26 LTS:

```sh
npm install
npm test
node examples/check.mjs
```

Lint one skill directory:

```sh
npm run build
node bin/lint-skill.mjs path/to/my-skill
```

The command prints one JSON report and exits 0 when there are no findings, 1 when findings exist (including a missing `SKILL.md`, reported as `SKILL_MD_MISSING`), and 2 for invalid input (missing argument, unreadable or oversized `SKILL.md`, more than 512 entries across the whole directory tree, including subdirectories and skipped non-regular entries). The report contains only stable finding codes, frontmatter field names, and skill-relative link targets — never file contents or absolute paths.

## Checks

- Frontmatter delimiters are present and terminated; lines in the bounded subset (top-level `key: value` pairs) parse, with no duplicate keys.
- `name` is present, 1–64 characters, lowercase alphanumeric words joined by single hyphens, and equal to the skill directory name.
- `description` is present and at most 1,024 characters.
- Top-level frontmatter fields are limited to the specification set: `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`.
- `SKILL.md` is at most 500 lines (the specification's progressive-disclosure guidance).
- Single-line inline Markdown links in the body (including optional titles and angle-bracket destinations) resolve to files inside the skill directory; links that escape the directory with `..` are reported separately. Decode percent-encoded local path components before checking the skill-relative file list; malformed encodings produce an invalid-link finding without printing the target. External URLs, same-page anchors, reference-style links, and links written as code examples are not checked. Indented code is measured relative to a containing list item.

Frontmatter parsing intentionally supports only the scalar subset above plus a one-level indented mapping of simple scalar strings under `metadata:`. Metadata values are not otherwise interpreted. Full YAML features (block scalars, flow mappings, anchors) are outside scope; a skill that needs them gets `FRONTMATTER_INVALID` rather than a partial parse.

## Library

Import `lintSkill` from `dist/index.js` with `{ directoryName, skillMarkdown, files }`, where `files` lists the skill directory's files as POSIX-style relative paths. It returns findings with the same codes as the CLI.

## References

- https://agentskills.io/specification — Agent Skills specification (name/description rules, file layout)
- https://github.com/anthropics/skills — reference skills and the skill-creator evaluation workflow

## 日本語

Agent Skillフォルダを、公開仕様にもとづいてオフラインで検証する開発用ユーティリティです。npm install、npm test、node examples/check.mjs の順で実行してください。スキルの指示内容の良し悪しを判定するものではありません。MITライセンス、TypeScript開発依存もMITです。npm公開はしていません。

### Optional compatibility profile

```sh
node bin/lint-skill.mjs --check-compatibility path/to/my-skill
```

The [Agent Skills compatibility field](https://agentskills.io/specification#compatibility-field) may be omitted. This optional profile checks that a provided value is a supported single-line string with 1–500 Unicode code points. An astral character counts once; combining marks count separately. Blank/whitespace-only strings produce `COMPATIBILITY_EMPTY`, overlong strings produce `COMPATIBILITY_TOO_LONG`, and non-string or unsupported scalar forms produce `COMPATIBILITY_INVALID_TYPE` in addition to the existing parser finding. Bare empty fields are reported as empty, and quoted values such as `"false"` are strings. Values are never echoed, and no dependencies or environment requirements are inferred from them. Default checks are unchanged. Library usage: `lintSkill(input, { checkCompatibility: true })`.
