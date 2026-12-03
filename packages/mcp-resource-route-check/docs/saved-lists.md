# Check two saved resource list results

After building Resource Route Check, give the separate offline command two
local JSON files, in this order:

```sh
node dist/src/saved-lists.js resources.json resource-templates.json
```

Save only the MCP result objects, not complete JSON-RPC envelopes:

- `resources/list`: `{"resources":[{"uri":"app://host/users/me"}]}`
- `resources/templates/list`: `{"resourceTemplates":[{"uriTemplate":"app://host/users/{id}"}]}`

The files must represent complete lists. The adapter rejects any
`nextCursor` field, including an empty string; it never fetches the next page
or combines recordings. Each file must be regular UTF-8 JSON up to 4 MiB,
with at most 1,000 resources or 200 templates respectively. The URI subset
and per-URI size limit are the same as in the ordinary checker.

Listed resources are **samples only**. A template can enumerate an instance
in `resources/list`, so the adapter does not infer any fixed registrations.
To declare known fixed registrations, use the ordinary fixture with an
explicit `staticResources` list instead. The adapter does not read or execute
resources, record traffic, or write files.

The report uses the existing index-only `findings` array: exit 0 means clean,
1 means route findings, and 2 means invalid input. No input URIs, cursor
values, or paths are included in diagnostics.
