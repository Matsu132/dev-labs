---
name: bug-hunting-technique-selector
description: Classify ordinary software bugs from observed symptoms and choose a local debugging pattern. Use at triage when failures may be repeatable, intermittent, concurrent, memory-related, performance-related, environmental, or distributed.
---

# Bug-hunting technique selector

Choose the next experiment from evidence, not from a guessed root cause. Use only an authorized local checkout, inert test cases, or already-supplied sanitized artifacts. Do not access live systems, collect or expose secrets, reproduce vulnerabilities, or contact third parties. Route suspected security issues to the owner's existing defensive process rather than treating them as ordinary QA.

## Classify the observation

1. Record expected and actual behavior, the revision and workload, whether the input can be shared safely, and which observations are missing. Treat a reporter's guess about the cause as a hypothesis.
2. On the same revision, settings and input, does the result repeat? If it fails consistently, start with **deterministic logic**. If outcomes differ, mark **intermittent** and test whether order, workers, time, seeds or shared state change the outcome.
3. Is there a verified good revision and a bad revision under comparable conditions? Add **regression**. Is the main symptom a metric change with no wrong output? Prefer **performance regression** and require a comparable baseline before classifying revisions.
4. Do serial and parallel runs differ, or does a wait persist at a known synchronization point? Add **concurrency**. Does a native test process show growing retained memory, or did an authorized local diagnostic flag memory misuse? Add **native memory**. Treat these as separate observations even when both apply.
5. Does changing runtime, locale, settings or machine change the result on the same revision? Add **environment/configuration**. Does the report span components, or is it visible only in previously supplied redacted production evidence? Add **distributed/production-only**; use that evidence offline.
6. If multiple labels apply, follow the first prerequisite: capture transient evidence, then stabilize the predicate or quantify noise, then localize. If the reports do not distinguish classes, choose one cheap discriminating experiment and record the result as inconclusive if it does not separate them.

## Route from symptom to pattern

| Observable class | Primary pattern | Supporting patterns | Avoid until justified |
| --- | --- | --- | --- |
| Deterministic logic: the same small input fails every time | Hypothesis-driven isolation | Input ddmin; spectrum ranking with stable passing/failing coverage | Profiling to infer correctness; hot work is not necessarily faulty |
| Regression: a known revision passes and a later one fails | Git bisect with a stable predicate | Change minimization after narrowing; differential comparison | Labeling unbuildable or inconclusive revisions good or bad |
| Intermittent: identical runs pass and fail | Bounded statistical reruns | Order permutation; authorized local replay if observation makes it disappear | Bisect or spectrum ranking on unstable labels |
| Concurrency: behavior depends on overlap, ordering or resource waits | Hypothesis-driven isolation of ordering, ownership and waits | Controlled serial/parallel comparison; replay or race diagnostics in an ordinary local test | Adding sleeps as proof, or treating one recorded schedule as exhaustive |
| Native memory: retained memory grows or an authorized local diagnostic flags misuse | Sanitizer-guided ordinary QA for misuse; differential retention profiling for growth | Local minimized benign case; sanitized postmortem summary | Inferring a leak from one peak, sharing raw dumps, or attempting exploit reproduction |
| Performance: a comparable workload got measurably slower or costlier | Differential profiling after fixing the baseline and noise floor | Repeat measurements; benchmark bisect with an inconclusive band | One latency sample or ranking only by the hottest frame |
| Environment/configuration: same revision behaves differently between contexts | Differential comparison of one variable at a time | Local minimal fixture; supported runtime matrix | Requesting full environment dumps or changing several inputs at once |
| Distributed/production-only: one symptom spans components or exists only in supplied evidence | Offline log/trace correlation | Compare the expected sequence; reconstruct a local synthetic trace | Live instrumentation, raw customer logs or inferring causation from timestamp order alone |

## Pattern catalogue

The exit for every pattern is either evidence to carry into the core fix-and-regression-proof workflow or a specific gap to investigate next. A ranking, trace correlation or isolated observation is not proof of cause.

| Pattern and classes | Entry artifact | Core move | Exit evidence |
| --- | --- | --- | --- |
| Hypothesis-driven isolation (logic, concurrency, configuration) | Minimal observable failure and two plausible explanations | Write down competing predictions. Change one variable or replace one boundary locally; compare the actual outcome with both predictions. | An experiment rules out a candidate, confirms a mechanism, or identifies the next discriminator. |
| Git bisect (regression, measurable performance) | Verified good and bad revisions and a consistent test or statistical threshold | Classify a midpoint using the same workload and environment; skip unbuildable or ambiguous revisions. Verify the candidate and its parent separately. | A confirmed boundary or a clearly reported range when skips hide it. |
| Delta debugging of changes (regression, configuration) | A small suspect patch or configuration change set and a reliable outcome | In an isolated copy, partition the changes and test subsets or complements. Mark invalid combinations inconclusive; do not assume independence. | A reduced change set sufficient to retain the symptom, not necessarily a globally minimal cause. |
| Delta debugging of inputs, ddmin (logic, regression) | A valid failing synthetic input and a stable predicate | Remove groups of input parts and try valid subsets or complements. Reduce granularity only when removing a chunk is inconclusive or loses the symptom. | A smaller valid fixture that keeps the same failure; state the tested granularity. |
| Spectrum-based fault localization (deterministic logic or regression) | Multiple stable, labeled passing and failing tests with comparable coverage data | Rank statements by how much their execution is associated with failing versus passing tests. Check top candidates through isolation rather than equating association with blame. | A ranked shortlist and independent validation of a candidate, or insufficient evidence. |
| Record-and-replay (intermittent, concurrency) | An authorized recording of an ordinary synthetic run and a compatible local replay tool | Reproduce that recorded outcome offline; inspect the first observed divergence under the same schedule. If capture changes behavior, label the effect and use a lower-impact experiment. | One confirmed recorded sequence with its limits, or a documented inability to reproduce it. |
| Sanitizer-guided QA (native memory, concurrency) | A normal local test of owned code and an existing compatible instrumented build | Use ASan for memory-safety diagnostics, UBSan for undefined behavior and TSan for data races as appropriate. Treat diagnostics as leads, distinguish tool effects, and stay within ordinary defensive QA. | A diagnostic attributable to an owned component plus a safe regression test or a referral to security handling. |
| Stress and statistical reruns (intermittent, concurrency, performance) | Repeatable workload and an observation budget | Hold configuration fixed and count failures and trials, then vary one factor deliberately. State the independence assumption and stop criteria; a short green streak does not prove absence. | Failure-rate evidence, comparison with uncertainty, or an explicitly underpowered result. |
| Order permutation (intermittent, concurrency) | A seedable test set and a way to record seed, version and test files | Vary the order across runs, then replay a failing seed; rerun the implicated tests alone and in the relevant sequence. Use independent runs to estimate improvement. | A verified order dependency or evidence that another factor should be tested. |
| Differential comparison (configuration, logic, regression) | Comparable A/B observations from two contexts | Hold input and revision constant when studying environments, or hold environment and input constant when studying revisions. Change a single differentiator and repeat. | A bounded difference that predicts the outcome, or an explicit uncontrolled factor. |
| Profiling and differential flame graphs (performance, memory growth) | Paired profiles from comparable environments and workloads | Compare self time, allocations or wait deltas under matching units and sampling conditions. Confirm a high-delta candidate with a small experiment. | A measured contribution and before/after results using the same baseline protocol. |
| Postmortem summary and backwards analysis (native crash, intermittent) | An authorized, already-supplied sanitized diagnostic summary and matching build context | Work back from the first trustworthy failing state through its preceding transitions. Reconstruct the sequence in a harmless local fixture, without collecting or sharing raw memory. | A plausible origin supported by a safe test, or a list of missing evidence. |
| Log/trace correlation (distributed/production-only) | Redacted trace or log excerpts with safe correlations and component context | Reconstruct request and dependency order, accounting for clock offsets, retries and missing spans. Compare against a successful trace or synthetic expectation. | A first divergent boundary and a local verification plan, or a gap with uncertainty stated. |

## Handoff and sanity check

Send the class, selected pattern, evidence, assumptions, and first meaningful experiment to the core `bug-hunting-runbook` workflow (#324). Once the mechanism is supported, make the smallest safe fix, add a regression test or measured check, and rerun comparable controls. Use the dedicated flaky, performance, native debugging or instrumentation runbook when the chosen method needs more detail. If a referenced skill is not installed, use this catalogue and report the missing handoff rather than improvising a live experiment.

| Synthetic report | First route and a poor first choice |
| --- | --- |
| The same catalog always sorts equal labels incorrectly. | Isolation; avoid profiling correctness. |
| Sort order passes on a verified older revision and fails on a newer one. | Bisect after fixing the predicate; avoid guessing from the latest diff. |
| The same unit-test fixture fails in 3 of 30 identical runs. | Statistical reruns; avoid labeling a commit from a single run. |
| Two local workers stall at an ordinary queue barrier, but one worker finishes. | Inspect ownership and wait order; avoid proving a timing fix with a sleep. |
| A synthetic native parser's retained objects keep growing across equal workloads. | Differential retention profiling; avoid inferring a leak from one sample. |
| A warmed synthetic render is 20 percent slower across comparable repeated batches. | Differential profiling; avoid picking the hottest unchanged frame. |
| A date-format check passes on the same revision only under a different locale. | Compare locale with one variable changed; avoid changing the runtime simultaneously. |
| A supplied redacted two-component trace stops just after a retry boundary. | Correlate the offline events; avoid live log changes or timestamp-only conclusions. |
