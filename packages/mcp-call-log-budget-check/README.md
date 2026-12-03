# MCP Call Log Budget Check

Summarize timestamped or undated synthetic MCP call measurements already saved locally. This checker does not collect, probe, connect, replay, disclose request IDs or payloads, or compute costs.

From this package on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/exact.jsonl examples/policy.json
npm run check -- examples/one-call-over.jsonl examples/policy.json
```

Pass an explicit UTF-8 JSONL log and a UTF-8 JSON policy. Each line of the log is an object with a synthetic `tool` alias (up to 128 ASCII letters, numbers, periods, underscores or hyphens; begins with a letter or digit), `durationMs` (integer 0–86,400,000), `outcome` (`success` or `error`), and optional `timestamp` (UTC ISO date-time with seconds and optional exactly three fractional digits). Extra fields are invalid; never include arguments, results, request IDs, or real sensitive identifiers.

The policy needs a `global` budget, `byTool` budgets keyed by alias, or both. Each budget contains `maxDurationMs`, `maxErrorRateBps` (integer 0–10,000 basis points; 2500 is 25%), and `minCalls` (1–20,000). The matching tool budget overrides the global budget as a unit. The optional UTC date/timestamp `since` is inclusive and requires each row to have a valid timestamp. A date alone means midnight UTC. The log ceiling is 4 MiB, at most 20,000 lines (4,096 characters each) and 256 aliases in the selected window. The policy ceiling is 64 KiB and 256 overrides.

For each alias, the report gives call count, error count, error rate (fraction), arithmetic mean and maximum durations, and nearest-rank p95: sort ascending and use rank `ceil(0.95 * count)` (one-based). Error budget classification compares integers before division. Exact limits pass. `INSUFFICIENT_DATA`, `NO_TOOL_POLICY`, and `NO_CALLS_IN_WINDOW` are informational and do not assess the affected data. Actual duration/error budget breaches exit 1; otherwise valid input exits 0. Malformed input exits 2; malformed log rows report **one-based** line numbers, with no partial summaries or file paths.

No external dependencies or network activity.
