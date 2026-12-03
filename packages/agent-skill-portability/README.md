# Agent Skill portability reporter

Run `node index.mjs ./example-skill` on Node 26.14.0 or later 26.x. This is a static offline heuristic, not a specification linter or a guarantee of portability. Never evaluate, install, or run reported material. The tool is intended for trusted, static local fixture directories (not directory trees being concurrently modified).

| Code | Classification and scope |
| --- | --- |
| HOST_EXTENSION | Host-specific: top-level `allowed-tools` in initial YAML delimiters. The [Agent Skills spec](https://agentskills.io/specification) defines it as experimental; this is a portability signal, not a claim of exclusive Claude ownership. |
| HOST_VARIABLE | Host-specific: literal dollar references to `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PROJECT_DIR`, or `CLAUDE_CONFIG_DIR`; see the [plugin reference](https://code.claude.com/docs/en/plugins-reference), [hooks reference](https://code.claude.com/docs/en/hooks), and [settings](https://code.claude.com/docs/en/settings). |
| HOST_COMMAND | Host-specific: standalone slash tokens `/config`, `/permissions`, `/hooks` from [Claude Code commands](https://code.claude.com/docs/en/commands). |
| HOST_HOOK | Host-specific: `PreToolUse`, `PostToolUse`, or `UserPromptSubmit` from the [hooks reference](https://code.claude.com/docs/en/hooks). |
| SCRIPT_RUNTIME_UNKNOWN | Unknown: a regular file under `scripts/` has a shebang not matching the heuristic baseline `sh`, `bash`, `python3`, or `node`. Direct paths and simple `env` / `env -S` are recognized. Hosts need not supply even these runtimes. |

Matching is lexical, case-sensitive, and scans frontmatter value text and continuation lines, as well as examples and code blocks in the Markdown body; Standalone frontmatter comments are skipped, but inline comment syntax is not interpreted. It does not resolve meanings, aliases or validate YAML. Only the first line of scripts is used; scripts without shebangs are unclassified. Overall `portable` means no known signal found. Reports contain codes, one-based lines, the fixed field label and optionally a script-relative filename; never matched instruction text or shebang values. Don't share reports if filenames are sensitive.

Exit codes: 0 no findings, 1 findings, 2 invalid input. Maximum 256 KiB for SKILL.md, 1 KiB for a script first line, and 512 visited entries. Symlinks in the skill tree are skipped (a symlinked SKILL.md or root is rejected). Designed for Unix-like filesystems offering non-following file opens.
