# Claude Hook Shape Check

A dependency-free shape checker for a saved Claude Code `settings.json` or an explicitly supplied hooks-only JSON object. Use it only on local synthetic or authorized examples. It does not install hooks, start Claude Code, interpret commands or condition fields, access endpoints, run agents, or test whether any hook fires.

```sh
npm test
node bin/check.mjs examples/settings.json
node bin/check.mjs --hooks-only examples/invalid-hooks.json
```

Use Node 26.14.0 or a supported Node 26 release. No install is required. By default the checker reads the top-level `hooks` object; absence means no hooks were configured in that document. In `--hooks-only` mode the JSON document is the event map itself. One regular UTF-8 file up to 256 KiB is accepted. The checker bounds the total events, matcher groups, handlers, matcher length, and handler nesting before reporting.

The supported event/type inventory and matcher syntax are based on the [official Claude Code hooks reference](https://code.claude.com/docs/en/hooks). Literal names/lists and the documented wildcard spellings are recognized. Other bounded strings use syntax-only JavaScript regex compilation; no matcher is ever applied to a tool name, file, or event. Unknown custom names may be syntactically valid, and a valid pattern need not match anything. Event-specific semantic support, hook conditions, and non-command handler bodies are outside scope.

Commands are checked only for a non-blank string and compared as opaque values for duplicate detection; never parsed as shell input, shown, or executed. An identical duplicate is reported once per event and matcher, irrespective of handler object key order. Omitted, empty, and wildcard matchers share the catch-all duplicate group. Finite positive numeric timeouts are accepted.

Reports contain fixed finding codes and zero-based event, group, and handler indexes only. They omit event and matcher text, commands, paths, and all other configuration values. Exit 0 means no findings, 1 means configuration findings, and 2 means invalid invocation/document or a limit violation.
