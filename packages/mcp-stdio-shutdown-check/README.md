# Saved MCP stdio shutdown observations

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Supply synthetic, already normalized labels only. This tool does not launch or control a child process.

```json
{"version":"2025-11-25","transport":"stdio","cases":[{"order":"known","events":["input_eof","child_exit"]},{"order":"known","events":["input_eof"]},{"order":"unknown","events":["input_eof","child_exit"]}]}
```

In the [2025-11-25 shutdown guidance](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle#shutdown), the usual client sequence is to close the server's input and observe its exit separately. A server can also initiate shutdown. Each case is a single observed child timeline; `input_eof` means the input closed, and `child_exit` means a child exit was observed (not its outcome). For known order, list markers in observed order. If chronology is unreliable, mark it unknown. Empty marker lists mean no evidence. Early child exit is an observation, not an assertion of failure, and EOF alone is not proof of exit. Repeated or unsupported markers are fixture findings.

The checker does not infer process status, interpret exit codes, send signals, retry, read stream bodies, or examine live services. Limits: 256 KiB UTF-8 JSON, 512 cases and 8 markers per case. Prints fixed codes, severity and zero-based case indexes only. Exit 0 observation-only, 1 marker errors, 2 malformed/unsupported fixture. Tests: `node --test`.
