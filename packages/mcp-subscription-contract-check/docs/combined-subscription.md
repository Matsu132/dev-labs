# Check a grant and its saved events together

Build from `packages/mcp-subscription-contract-check`, then run the separate opt-in command:

```sh
npm run build
node dist/src/combined-cli.js examples/combined-subscription.json
```

Supply exactly one regular local UTF-8 JSON file (up to 256 KiB), with the usual normalized `capabilities`, `requested` and `honored` objects plus `requestId` and ordered `rows` from the single-subscription `--trace-events` format. The same requested and honored filters are passed to both checks. Use synthetic data only. This mode supports up to 2,048 rows, a numeric safe-integer or string request ID (up to 128 characters), and up to 256 resource strings per filter (up to 2,048 characters each). The event checker supports core filters only.

Exit 0 means no grant or trace errors; dropped requests can still appear as `REQUEST_NOT_GRANTED`. Exit 1 means an unsupported grant or a validly shaped trace with ordering, correlation or event membership findings. The grant check can fail even when an event is present in both filter objects. Exit 2 is malformed input, including unsupported event input. A malformed input does not produce partial grant diagnostics. Reports contain only codes and zero-based row indexes; grant findings use `null` and each grant code appears at most once. No URIs, request IDs, or local paths are printed.

This combines the existing checks; it does not infer capabilities, capture, connect, replay, or change the other modes.
