---
name: editorconfig-scoped-exceptions
description: Draft EditorConfig rules for an owned project, trace inherited and overriding settings for representative files, and preserve narrow format exceptions without reformatting the repository.
---

# Scope EditorConfig rules and exceptions

1. Identify repository-wide defaults and the consumers of each format. Ask which property and paths need an exception. Do not treat an intentional format constraint as merely personal preference.
2. Trace `.editorconfig` lookup from the file's directory toward its parents. The nearest applicable `root = true` stops ascent. Within each file, later matching sections take precedence for the properties they set; closer configuration files override inherited properties they explicitly set. Other properties continue to inherit.
3. Place shared rules at the project root and keep exceptions narrow. For example, trailing whitespace can carry a Markdown hard line break; if that is used, turn trimming off only for the Markdown files that need it. Avoid changing unrelated file types to fix one case.
4. Verify at least a default path, a nearer override, and an exception. Use a supported local editor or an already-installed EditorConfig tool if available. A config rule describes intended behavior; editor plugins and other formatters can differ. Do not imply that inspection proves all editors behave the same.
5. Return the proposed rules with effective values and rationale. Do not change global editor settings, Git line-ending conversion, or reformat the project as part of this runbook.

See [the synthetic hierarchy](example.md) and the [EditorConfig specification](https://spec.editorconfig.org/).
