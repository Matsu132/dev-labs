# Saved Agent Skill Git-mode check

[Git's executable-bit documentation](https://git-scm.com/docs/git-config#Documentation/git-config.txt-corefileMode) explains why a working tree may not retain a stored executable bit. This offline checker compares declared launch intent to **saved Git mode metadata**, not to the target filesystem or an operating system's ability to execute a file.

```sh
node packages/agent-skill-saved-git-mode-check/check.mjs packages/agent-skill-saved-git-mode-check/fixtures/sample.json
node --test packages/agent-skill-saved-git-mode-check/test/check.test.mjs
```

Supply one synthetic strict UTF-8 JSON file (max 128 KiB) containing `schemaVersion: 1` and up to 512 ordered `entries`. Each row specifies `launchMode` as `direct`, `interpreter`, or `not-launched` and optionally `gitMode` as a string. Regular Git modes are `100644` (no executable bit) and `100755` (executable bit present). Require the latter only for regular files declared `direct`; regular interpreter entries do not require this bit. Omit the field when mode is unavailable; omission for direct/interpreter is unrecorded. Known non-regular modes (symlink, submodule, tree) and not-launched declarations are out of scope, not runnable. Other modes and input fields are rejected.

No path, command, contents or shebang is part of the data; only statuses and zero-based finding positions are printed. Exit 0 means no in-scope findings; 1 means missing or unrecorded mode; 2 means invalid input or usage. No filesystem lookup for entries, Git command, mode change, process launch, or network.
