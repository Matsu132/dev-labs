---
name: diagnostic-instrumentation-runbook
description: Plan and remove minimal local diagnostic probes for an ordinary application bug when existing tests do not distinguish competing explanations. Use with authorized synthetic fixtures only.
---

# Diagnostic instrumentation

Work in an isolated local test harness with synthetic input and no external I/O. Do not instrument deployed code, collect live runtime data, or send diagnostic output anywhere. Use the [bug-class selector (#326)](https://github.com/Matsu132/dev-labs/issues/326) if lack of evidence blocks classification; run this procedure to get the missing observation, then return to the selector.

1. **State the question.** List at least two competing explanations. Write what each predicts under the same synthetic fixture, including an invariant that should hold. Do not add a probe unless an observation from it could distinguish those predictions. If the fixture cannot separate them, improve the fixture before instrumenting.
2. **Start at the midpoint.** Draw the short path from normalized input to failing assertion. Pick a checkpoint at the boundary halfway through the suspected path, not a log on every line. If the invariant is already broken, narrow to the upstream half; otherwise probe the downstream half. Repeat with one boundary at a time; remove redundant probes as you go. Keep entry/exit probes only if needed to tell which side of a stage first diverges.
3. **Use one allowlisted record shape.** Record run-local synthetic correlation label, sequence number, checkpoint name, minimal synthetic input shape or count, branch enum, and invariant status. If elapsed time matters, use a monotonic elapsed value rather than a wall-clock timestamp. When a harness has request IDs, correlate using a generated local alias, never the raw ID. Construct structured records from an explicit allowlist, not a metadata spread, payload, error object, or automatic serialization. No credentials, tokens, personal data, raw parameters, arbitrary strings, or stack dumps; follow the repository's [redaction work (#196)](https://github.com/Matsu132/dev-labs/issues/196) and [local sharing guidance (#296)](https://github.com/Matsu132/dev-labs/issues/296).
4. **Compare passes and failures.** Capture the same probe set with the same fixture seed, run shape, and ordering assumptions. Align by checkpoint and sequence instead of comparing whole files. The first differing invariant or branch is the next boundary to investigate, not proof of root cause. If no matched runs are available, record the gap rather than guessing.
5. **Measure the observer effect.** For a timing-sensitive local test use a small fixed-size memory buffer or a bounded sampled counter, drained only after the test. Record overflow and keep instrumentation out of hot loops where possible. Before trusting the result, compare failures per equal numbers of fixture runs with instrumentation off and on under identical inputs and scheduling controls. Repeat with a smaller probe if the rates or ordering differ; “does not fail when instrumented” is not a fix. Probes must not alter return values, branching, error propagation, or externally visible behavior.
6. **Close and remove.** Add the permanent regression assertion before removing temporary probes, then rerun with probes disabled. Record the tested cause and remaining uncertainty in the [root-cause record (#324)](https://github.com/Matsu132/dev-labs/issues/324). For each ledger row, confirm removal and discard temporary outputs. If a permanent diagnostic is useful, document why, require a separate review of its fixed schema/level gating, and do not promote it in this task.

## Probe ledger

| Probe | Boundary | Question and possible observations | Allowed fields and bounds | Removal condition / disposition |
| --- | --- | --- | --- | --- |
| P1 | Stage A → stage B | If count is already wrong, narrow upstream; otherwise narrow downstream. | Synthetic label, order, checkpoint, count, branch, invariant; small fixed buffer. | Remove after first useful comparison or after the regression passes; record the result. |

Use the [worked example](example.md) to exercise the checklist without running any real application.
