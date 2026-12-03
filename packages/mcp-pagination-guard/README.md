# MCP Pagination Guard

A small dependency-free TypeScript developer library for collecting MCP catalogs safely before publishing a replacement snapshot. It rejects cursor cycles, duplicate identities, malformed page envelopes and page/item budget exhaustion. It never returns a partial catalog on failure.

## Why

MCP lists use opaque cursors. Catalog diff tools such as [mcpdiff](https://github.com/samlader/mcpdiff) focus on contract changes; this library focuses on bounded traversal before diffing or replacing a gateway catalog. [SDK issue #2614](https://github.com/modelcontextprotocol/typescript-sdk/issues/2614) illustrates a related but distinct metadata atomicity problem. This helper does not repair SDK internal caches or validate JSON Schema.

References: [MCP pagination](https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination), [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk).

## Build

Node.js 26 LTS, from this directory:

```sh
npm install --ignore-scripts
npm test
node examples/check.mjs
```

## SDK adapter example

```ts
import {collectCatalog} from './dist/index.js';
// client is an already connected MCP TypeScript SDK v1 Client
const next = await collectCatalog(async cursor => {
  const page = await client.listTools({cursor}, {timeout: 10000});
  return {items: page.tools, nextCursor: page.nextCursor};
}, tool => tool.name);
// Replace your application-owned catalog only after success.
```

Defaults: 100 pages, 10,000 items. Empty cursors are opaque values. No network, filesystem, credential handling or runtime dependencies in the library itself. The caller must supply transport timeouts, byte limits, schema validation and authorization; the item budget is not a memory-byte limit. This is a developer library, not a remote MCP server. SDK integration example is illustrative, not an integration test.

### SDK v2: one raw page at a time

[SDK v2 list methods aggregate by default](https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2#client-list-methods). If you need each page for guard checks, use the raw request shape instead of passing the high-level `listTools()` result to the guard. The [executable adapter](examples/sdk-v2-adapter.mjs) injects a mock for this request. It omits the first cursor, passes an empty cursor unchanged, and stops as soon as a response omits `nextCursor`.

```sh
npm run build
node examples/sdk-v2-adapter.mjs
```

This is an offline illustration of the request shape, not an SDK integration or transport test.

## Cancelling a collection

Pass an optional `signal` alongside the page and item limits. Cancellation rejects with the signal's reason without returning any catalog. The collector does not start another page after cancellation and discards a page that finishes after cancellation. To cancel an in-flight request promptly, also wire the same signal into your own page-fetching transport; the collector does not interrupt unrelated promises.

```ts
const signal = controller.signal;
const next = await collectCatalog(cursor => fetchPage(cursor, {signal}), tool => tool.name, {signal});
```

## Replay a recorded catalog in CI

After building, run the offline replay CLI against one local fixture:

```sh
npm run build
node bin/replay.mjs examples/recording.json
```

Use a nonempty JSON array of pages in request order. Each page has an `items` array of nonempty identity strings (such as tool names), an optional `requestCursor`, and an optional `nextCursor`. Omit `requestCursor` on the first page and omit `nextCursor` on the last. Copy the preceding next cursor exactly into each subsequent request cursor, including the empty string. This format deliberately does not contain whole protocol responses. Use one regular local UTF-8 file, up to 1 MiB (1,048,576 bytes), including whitespace and multibyte text. The CLI rejects larger files and malformed UTF-8 before parsing JSON. The file ceiling is separate from the page and item limits.

The CLI prints one JSON object. Exit 0 returns page and item counts, exit 1 reports a guard rejection (such as `CURSOR_CYCLE` or `DUPLICATE_ID`), and exit 2 reports invalid input (such as `MISSING_PAGE`, `CURSOR_MISMATCH`, `TRAILING_PAGES`, or `INVALID_FIXTURE`). Reports never include cursor values, identities, or local paths. No connections are made.

### Optional page and item limits

```sh
node bin/replay.mjs --max-pages 3 --max-items 250 --diagnostics examples/recording.json
```

Put flags before the fixture path. Supply each limit at most once as decimal
digits representing a positive safe integer (at most 9007199254740991).
Omitted limits retain the collector defaults of 100 pages and 10,000 items.
A recording that completes exactly at a limit succeeds; a continuation beyond
the page limit or a page that would put the item count above the item limit
fails with `PAGE_LIMIT` or `ITEM_LIMIT` and exit 1. Invalid options return
`INVALID_FIXTURE` and exit 2. Use `--` before a fixture name that starts with
two dashes. These limits do not cap the input file's byte size.

### Optional page-index diagnostics

```sh
node bin/replay.mjs --diagnostics examples/recording.json
```

With `--diagnostics`, a failure contains only `code` and `pageIndex`. Success
and exit statuses are unchanged. The index is zero-based; it identifies:

- The malformed recorded entry, or the page with the mismatched request cursor.
- The second occurrence's page for duplicate identities (the same page if both occur there).
- The page whose returned cursor cycles or whose items exceed the item budget.
- The first unconsumed position for a missing page, a trailing page, or a continuation stopped by the page limit. This position can be one past the recording's end.

Invalid arguments, unreadable files, invalid JSON, or a non-array/empty
recording have no known page and report `null`. No paths, cursor values or
identities are included.

### Assert a replay outcome

```sh
node bin/replay.mjs --expect SUCCESS examples/recording.json
node bin/replay.mjs --expect DUPLICATE_ID --diagnostics examples/duplicate-recording.json
```

`--expect` accepts `SUCCESS`, `CURSOR_CYCLE`, `DUPLICATE_ID`, `PAGE_LIMIT`, or `ITEM_LIMIT` once before the path. A match exits 0 and prints the original result shape (counts for success or the matching guard code for rejection). A different outcome exits 1 with `UNEXPECTED_OUTCOME` and, with diagnostics, the guard's page index or `null` if replay succeeded. Invalid options and malformed, incomplete, or inconsistent recordings always exit 2, even if the replay could trigger the named guard first. Assertion mode checks the whole recording's cursor sequence before running the guard: include all pages through an omitted or repeated continuation, even when checking an early page or item budget. Without `--expect`, previous reporting and exit statuses are unchanged.

## 日本語

MCP Gatewayなどで tools/list を全ページ取得する際、カーソル循環や重複ツール、取得上限超過を検知します。途中で失敗した場合は不完全なカタログを返しません。上記の手順でビルドし、SDKのlistToolsをアダプターとして渡してください。通信タイムアウトや認可は呼び出し元で管理します。

MIT. No automatic npm publication.
