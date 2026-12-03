# AG-UI Event Lifecycle Check

Validate a bounded saved stream against the [AG-UI 1.0 event types](https://github.com/ag-ui-protocol/ag-ui/blob/main/docs/spec/1.0/schema.mdx#eventtype) and this local lifecycle profile. The checker never creates a stream, connects to an agent, renders events, replays actions, or applies state patches.

```sh
node packages/ag-ui-event-lifecycle-check/cli.mjs packages/ag-ui-event-lifecycle-check/fixtures/valid.jsonl
```

Use the repository's pinned Node.js 26. Normalize a capture to a UTF-8 file with one event object per physical line, no SSE `data:` prefixes or blank lines (LF or CRLF, final newline optional). Provide one regular file of up to 256 KiB, 2,000 lines and 16 KiB per line.

The profile accepts sequential runs in one capture. `RUN_STARTED` opens a run and `RUN_FINISHED` or `RUN_ERROR` closes it. Finished IDs must match; `RUN_ERROR` may omit the ID, in which case it closes the current run. Each run has its own text and tool start IDs. Explicit text content/end and tool args/end/result events require a preceding matching explicit start in that run. Chunk events are recognized but not expanded. Only `STATE_DELTA` patch structure is inspected, not applied. Other supported families are recognized, not fully schema-validated.

Findings identify unrecognized types, malformed lines, orphan text/tool events, overlapping/duplicate opens, incorrect or missing terminals, or events after a terminal. `RAW` and `CUSTOM` are recognized and separately reported as non-blocking notices when inside a run. Output includes only codes and **one-based physical line numbers**, never event IDs, event content, args or pathnames. Exit codes: **0** for no findings (notices permitted), **1** for lifecycle or line findings, **2** for invalid arguments or unreadable/out-of-bounds file input.
