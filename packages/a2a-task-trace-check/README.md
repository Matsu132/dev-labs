# A2A Task Trace Check

Offline lint for normalized **synthetic** saved task metadata. This package
does not parse wire payloads, send messages, start tasks, poll agents, replay
streams, handle authentication or interact with endpoints.

```sh
npm test
npm run check -- examples/task.json
```

Provide a JSON array in observation order. A row has a `method` label and
opaque `task` label. The normalized method labels are `message/send`,
`message/stream`, `tasks/get`, and `tasks/cancel`. These are local labels,
not a wire parser or callable interface.

- Mark a newly observed task with `created: true` on a send or stream row,
  with its initial observed `state`. Get and send rows require a state.
- A stream row requires either a state or at least one artifact label.
  A cancel row may have no state: no transition is inferred from intent.
- The optional `artifacts` array contains opaque labels only, not contents.
  Store all final artifact labels in the first observed terminal record if
  they were observed together. Repeated snapshots of known labels are fine.

States are `submitted`, `working`, `input-required`, `auth-required`,
`completed`, `failed`, `canceled`, and `rejected`. The last four are
terminal, based on the [official A2A task model](https://a2a-protocol.org/latest/specification/#413-taskstate).
This local observation policy allows skipped intermediate states (including a
first observation that is already terminal) but forbids changing a terminal
state and returning to `submitted` after progress. It does not claim to
validate a complete protocol session or auth exchange.

Findings show only zero-based `row` and stable `code`:

- `INVALID_TRANSITION`: terminal state changed or state regressed to submitted.
- `ARTIFACT_AFTER_TERMINAL`: an artifact first appears after a previously
  observed terminal row. New artifacts on the terminal row itself are allowed.
- `UNKNOWN_TASK`: no earlier creation row.
- `DUPLICATE_TASK`: a second creation of the same task label.
- `INVALID_FIXTURE`, `UNKNOWN_METHOD`, `UNKNOWN_STATE`: malformed input or
  unsupported local labels. The row is `null` for file/fixture-level errors.

Inputs are regular UTF-8 JSON up to 1 MiB, with up to 2,000 rows, 100 artifacts
per row, and 128 code units per label. No IDs, payloads or paths appear in
reports. Exit 0 is clean, 1 means lifecycle findings and 2 means invalid input.
