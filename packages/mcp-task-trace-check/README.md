# MCP Task Trace Check

Validate a **normalized, saved, synthetic** lifecycle fixture offline. This
tool never creates, polls, cancels or replays an MCP task. It does not parse
wire messages, payloads, credentials, or timing metadata.

```sh
npm test
npm run check -- examples/task.json
```

The fixture contains an `events` array (in order) and optional boolean
`incomplete`. An event contains an opaque local `task` label and an `event`:

- `create`: records an observed creation and its initial `status`.
- `status`: records an observed status in a saved response or notification.
- `result`: marks a result consumed by the recording's caller. It is not a
  wire method name. If the terminal result came in a status observation,
  record that status before this marker.
- `cancel`: records cancellation intent, not a confirmed transition.

`create` and `status` require one of `working`, `input_required`,
`completed`, `failed`, or `cancelled`. The last three are terminal.
An acknowledged cancel can still be followed by `completed` if completion
wins the race. Only a recorded terminal status is treated as final.
See the [official MCP Tasks extension specification](https://tasks.extensions.modelcontextprotocol.io/specification/2026-07-28/tasks).

The report contains only a zero-based `row` and a stable `code` per finding:

| Code | Meaning |
| --- | --- |
| `RESULT_NOT_COMPLETED` | A result marker precedes an observed successful completion, or follows failure/cancellation. |
| `TERMINAL_STATE_CONTRADICTION` | A later status conflicts with the first confirmed terminal state. |
| `UNKNOWN_TASK` | A status, result or cancel refers to a task not yet declared. |
| `DUPLICATE_TASK` | The label was already created in this fixture. |
| `UNFINISHED_TASK` | At the last observed status, a task remains nonterminal without `incomplete: true`. |
| `INVALID_FIXTURE` | Malformed data; the row is `null` for file or fixture-level errors. |

Input must be regular UTF-8 JSON up to 1 MiB with at most 2,000 events and
128 code units per label. Extra fields are not accepted. Exit 0 is clean,
1 means lifecycle findings and 2 means invalid input. No task identifiers,
payloads, file paths or status messages are printed. No dependencies or
publication.
