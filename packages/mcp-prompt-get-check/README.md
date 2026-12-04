# Saved MCP prompts/get check

Run `node index.mjs fixture.json` on Node 26.14.0 or a later Node 26 release. Supply one bounded synthetic JSON file. This checks the [2026-07-28 prompts contract](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts), never renders a prompt, interprets instructions, decodes media, or opens references.

```json
{"catalog":{"prompts":[{"name":"sample","arguments":[{"name":"topic","required":true}]}]},"exchanges":[{"request":{"method":"prompts/get","params":{"name":"sample","arguments":{"topic":"example"}}},"response":{"result":{"resultType":"complete","messages":[{"role":"user","content":{"type":"text","text":"Synthetic example"}}]}}}]}
```

Pairs are already matched, so IDs and framing are outside scope. Requests use exact catalog names and string argument values (an empty string is still present). Additional string arguments are not judged. Results are counted as complete containers, protocol errors, or interim `input_required` envelopes; interim MRTR content is outside scope. A protocol error is a valid envelope, not a successful prompt; it does not suppress independent request findings. Counts describe envelopes, not conformance. Complete messages retain original order and recognize user/assistant roles and basic text, image, audio, resource link and embedded-resource field shapes. MIME syntax, Base64 validity, URI semantics, and content annotations are out of scope.

Input cap is 256 KiB; up to 512 prompts, 128 arguments per prompt, 256 exchanges, and 128 messages per successful result. Outputs only fixed codes, zero-based indexes, and counts, not names, values, messages or URLs. Exit 0 no shape findings, 1 findings, and 2 malformed fixture container or unreadable input. Run `node --test`.
