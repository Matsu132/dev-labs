# Separate observed notifications from different capture groups

[Go MCP SDK v1.9.0](https://github.com/modelcontextprotocol/go-sdk/releases/tag/v1.9.0) documents SDK session methods such as `ServerSession.NotifyToolListChanged` for open subscriptions in that SDK session. These examples use a test harness label for each saved stream. A label is not an MCP header, wire session ID, or authorization boundary.

The two synthetic streams both use numeric subscription ID 0. We first match the exact original ID, then count rows in the expected group, rows in a different recorded group, and rows without group evidence. A known received row in one stream is not evidence about the other stream. Zero expected-group observations means **not observed in this fixture**, not **not delivered**. This is a supplement to the existing interleaved subscription checker, not a live SDK test.

Run from the repository root:

```sh
node --test docs/dec4-go-subscription-stream-groups/check.test.mjs
```

Only the fixture file is read. No network, credentials, or actual capture is needed.
