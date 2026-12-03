# Claude Plugin Manifest Check

Preflight one local plugin and optionally a local marketplace, without installing or loading anything:

```sh
node packages/claude-plugin-manifest-check/cli.mjs ./my-plugin --marketplace ./my-marketplace
node --test packages/claude-plugin-manifest-check/test/*.test.mjs
```

The selected plugin directory is expected to contain `.claude-plugin/plugin.json`. The default manifest check requires only `name`, following the [official manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference#fields); an absent version and a different directory basename are not manifest errors. Add **`--repo-profile`** to require an explicit nonblank version and matching directory names as local repository policy. This profile also requires manifests for local marketplace entries even when the official loader could use an inline entry.

The checker supports manifest path declarations for skills, commands, agents, hooks and MCP config/bundle files, including command object maps and mixed inline/path arrays. It checks declared paths against [component path rules](https://code.claude.com/docs/en/plugins/manifest-reference#path-rules). Remote MCP bundle references get only a local HTTPS URL and .mcpb/.dxt path-suffix check. The checker does not load inline configurations, open referenced component files, interpret commands/arguments, inspect default component directories, validate runtime behavior, or fetch bundles. Local [marketplace sources](https://code.claude.com/docs/en/plugins/create-marketplace#write-relative-paths-from-the-marketplace-root) are checked from the marketplace root for a directory; marketplace metadata must include an owner name, and a present plugin manifest must match its entry name. When a local plugin has a manifest, an entry with `strict: false` cannot also declare commands, agents, skills, hooks, output styles or themes ([official precedence](https://code.claude.com/docs/en/plugins/manifest-reference#how-entry-fields-combine-with-pluginjson)). No conflict is reported for these fields if the local manifest is absent or `strict` is unset or `true`. Remote entry objects are not followed.

The checker works on a stable local checkout. It rejects traversal and symbolic links along manifest and component paths and does not attempt to sandbox a directory being changed concurrently. Manifest files are bounded to 256 KiB, inspected lists/maps to 100 entries, and declared paths to 1,024 characters and 32 segments. Reports contain stable codes and logical locations (object-map rows have an ordinal, not their actual key); no input paths, names, configuration values or contents are echoed. Exit 0 is clean; exit 1 is findings; exit 2 is a CLI/input failure.
