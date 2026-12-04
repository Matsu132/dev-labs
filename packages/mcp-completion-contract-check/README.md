# MCP completion contract check

Run `node index.mjs fixture.json` with Node 26.14.0 or later within 26.x. Supply bounded, synthetic saved JSON. Do not capture or send live traffic. Only the provided regular file is read; resources are never opened, expanded or resolved.

The [2026-07-28 completion contract](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/completion) advertises a `completions` capability and supports prompt and resource references. This is a normalized set of already paired exchanges, not a wire-envelope or JSON-RPC ID checker:

```json
{"capabilities":{"completions":{}},"catalog":{"prompts":[{"name":"sample"}]},"exchanges":[{"request":{"method":"completion/complete","params":{"ref":{"type":"ref/prompt","name":"sample"},"argument":{"name":"language","value":"p"}}},"response":{"result":{"resultType":"complete","completion":{"values":["python"],"total":1,"hasMore":false}}}}]}
```

Resources can match an exact saved `resources[].uri` or exact `resourceTemplates[].uriTemplate`; no template expansion is attempted. Materialize any expected concrete resource URI into the fixture if validating it. Requests may include string-valued `context.arguments`. Responses may contain a valid JSON-RPC error rather than a result; these are not reported as malformed success results. Successful responses require `resultType: "complete"`. Values are at most 100 strings. Optional total is a nonnegative safe integer no smaller than the returned count, and optional hasMore is boolean. This tool does not judge suggestion ranking or whether suggestions are sensible.

Findings contain codes and zero-based exchange indexes only. Input cap: 256 KiB, 256 exchanges, 512 rows per catalog group. Exit 0 no shape findings, 1 findings, 2 invalid fixture container or unreadable input. Run `node --test` for synthetic CLI tests.
