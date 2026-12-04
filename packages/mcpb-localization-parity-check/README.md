# MCPB localization parity check

Compare saved MCPB 0.4 manifest declarations and a bounded **local snapshot ledger** of locale overrides. The [MCPB localization guide](https://github.com/modelcontextprotocol/mcpb/blob/main/MANIFEST.md#localization) places default text in the base manifest, permits partial override files, and only uses tool/prompt description overrides for names declared in that manifest.

```sh
node packages/mcpb-localization-parity-check/cli.mjs packages/mcpb-localization-parity-check/examples/manifest.json packages/mcpb-localization-parity-check/examples/locales.json
```

The ledger is this checker's explicit saved format: `{"locales":[{"locale":"ja-JP","resourcePath":"i18n/ja-JP.json","overrides":{"tools":[{"name":"example","description":"…"}]}}]}`. The projected `overrides` fields are `description`, `long_description`, `display_name`, `author.name`, `keywords`, and the named tool/prompt description arrays. Omitted strings or declarations are fine. Defaults from the localization guide for omitted settings are `en-US` and `mcpb-resources/${locale}.json`; this is not a full schema check. The supported template is a literal relative JSON path with exactly one placeholder. The supplied path is compared with the label inserted as text, not opened or loaded.

Locale tags use the native Node Intl structural/canonical locale subset; unsupported tags are flagged rather than guessed. Canonical aliases and case variants detect duplicate locale rows and default-locale overrides, while saved resource path comparisons use the caller's exact label and path case. The checker reports orphan tool/prompt names, duplicates, wrong resource path, unsupported fields/tags and redundant default-resource rows. It does not require a full translation for every locale or choose runtime locale fallbacks.

Inputs are local UTF-8 regular JSON files up to 256 KiB each, with at most 128 locale rows, 512 entries per inspected tool/prompt list and 64 JSON levels. Symlink input files and duplicate JSON keys are rejected. Exit **0** means no findings; **1** findings; **2** invalid or unsupported input. Reports contain only fixed codes, field/group labels and zero-based indexes, never paths or translation text. No locale file loading, bundle inspection, network, or execution is performed.
