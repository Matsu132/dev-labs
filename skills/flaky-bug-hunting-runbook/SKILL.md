---
name: flaky-bug-hunting-runbook
description: Diagnose intermittent failures in local tests and synthetic fixtures. Use when the same revision sometimes passes and sometimes fails, then distinguish regression from flake, isolate the cause, capture evidence, and verify the fix with planned reruns.
---

# Hunt a flaky bug

Use a local isolated checkout, synthetic data, and existing free tooling. Do not change live systems, contact third parties, fetch dependencies, or enable broad capture. Keep existing test assertions and report actual original outcomes, not the final retry result.

1. **Confirm non-determinism.** Record commit, test selection, command, runtime/dependency versions, fixture, runner conditions, order, process/cache reset, concurrency, and seed. Start with 10 fresh full trials under the same conditions, retaining every result and failure signature. One pass and one failure with the same revision, selection, configuration, and order establish that the outcome is not deterministic under the observed conditions; they do not identify the cause or prove it predates the change. A failure that always follows one order indicates conditional order dependence, not random behavior within that order. Ten runs are only a first screen, and ten green runs do not rule out rare failures. Pick the actual sample size *before* running.
2. **Separate a regression from a flake.** Ask whether the failing test executed the changed code on the failing run. A coverage miss, as used by DeFlaker, weakens the case for a direct regression; it cannot exclude changed setup, data, configuration, dependencies, an indirect effect, or incomplete coverage. Compare the parent and candidate revisions with the same fixture, runner settings, and blocked sequence of orders/seeds. Keep coverage-enabled trials separate from minimal-observation trials because coverage can affect timing. Do not label a failure pre-existing until evidence supports that claim.
3. **Classify with the cheapest discriminating experiment.** Hold all other factors fixed and record both a control and the changed condition. Use the taxonomy in Luo et al. to choose an initial hypothesis, not as a probability distribution for this project.

   | Suspect | First comparison | Corrective change |
   | --- | --- | --- |
   | Async wait | Replace timing guesses with a controlled delayed local fixture; observe the readiness signal versus the assertion. | Await readiness/settling with a bounded timeout and a justified assertion; don't add sleeps. |
   | Concurrency | Compare normal versus serial/one-worker runs on the same fixture and order; where possible control two benign schedules using barriers. | Fix synchronization, ownership, or cancellation and teardown; keep a controlled schedule regression. |
   | Test order | Compare the target alone in a clean process, fixed normal suite order, and changed suite order; minimize the preceding tests once a seed fails. | Remove test-order dependencies, reset state, and add a regression that recreates the former contaminant. |
   | Shared state/resources | Compare shared versus fresh per-test temporary paths, data and process; record leaked resource counts when available. | Isolate state and clean up on success and failure; await cleanup. |
   | Time | Freeze a local fake clock or vary timezone/timing boundaries one at a time. | Inject clocks and make time assumptions explicit; assert boundaries. |
   | Randomness | Pin the implicated generator's seed, then compare with a varied, recorded seed series. This is separate from the test-order seed. | Inject the generator, use deterministic fixtures where appropriate, and preserve failing inputs. |
   | Network or I/O | Substitute a synthetic in-process fake or saved redacted fixture; simulate one delay or failure without traffic. | Handle allowed failures deliberately, avoid shared I/O state, and add a fixed virtual fixture that exercises the condition. |

   For a Node 26.14.0 suite using the built-in runner, use the same two local test files in both runs (replace these example paths with the actual selection):

   ```sh
   node --version
   node --test --test-concurrency=1 --test-randomize test/a.test.mjs test/b.test.mjs
   # Example: use the uint32 seed printed in the failing run, here 424242.
   node --test --test-concurrency=1 --test-random-seed=424242 test/a.test.mjs test/b.test.mjs
   ```

   Keep the revision, exact file set, Node version, flags, seed, and other controls together. Both flags were added in Node 26.1.0; a fixed seed enables randomization and controls file order and queued test order, not the application RNG or OS scheduling. Do not combine either with `--test-rerun-failures` or `--watch`. The serial example is useful for order diagnosis; repeat verification under original concurrency if it affected the bug.
4. **Capture before it vanishes.** Preserve the first failing assertion and earliest divergent observation. Prefer sparse, bounded structured events with local synthetic correlation IDs, relative timestamps, worker/order labels, and sanitized state transitions; never include credentials or bodies. Save a small failure-only trace locally. If a local fixture already supports record-and-replay, keep its version and validate that replay reproduces the same signature. Instrumentation can change timing or ordering: alternate minimally observed and instrumented trials with the same planned controls, log outcomes by cohort, and avoid claiming a fix if only the instrumented cohort passes.
5. **Fix the class and measure evidence afterward.** Add a targeted deterministic regression where possible. Preserve a fixed failing witness to test the specific failure, and use a separately planned rerun cohort on the repaired revision to measure exposure. For order-dependent flakes, use fresh processes and independently selected order seeds representative of the original failure condition; record every seed and avoid reusing the witness as if it were an independent draw. Hold feature/test assertions constant. For independent, identically distributed Bernoulli runs with per-run failure probability `p`, the chance of missing all failures is `(1-p)^N`. For a 5% miss budget use `ceil(log(0.05) / log(1-p))` trials:

   | Failure probability to detect | Minimum independent trials | Chance of zero failures |
   | --- | ---: | ---: |
   | 20% | 14 | about 4.40% |
   | 10% | 29 | about 4.71% |
   | 5% | 59 | about 4.85% |
   | 1% | 299 | about 4.95% |

   Example: if the old fixture failed 5 of 100 trials, 59 comparable independent trials with zero failures would be evidence against persistence at a *fixed* 5% rate, not proof of absence. The measured baseline itself is uncertain; report its counts and choose an explicit lower rate when needed rather than claiming the estimate is exact. Repeated use of one seed, warm cache, host, or scheduler condition can correlate runs; multiple seeds alone do not guarantee independence. Use clean processes, sample representative conditions, and report results separately by cohort. If independence or a relevant sample size cannot be defended within the local budget, report that limit, not the advertised confidence. Do not stop early at the first green run.
6. **Quarantine only as a temporary exception.** Keep the test and its failure visible. Document the reason, owner, tracking issue, re-validation date, and criteria for restoration. Preserve a local reproduction command and run this test in its permitted validation workflow rather than letting retries silently erase it. Never delete or weaken the test as the fix.

## Handoff

Record the failing and passing signatures, commit and controls, runs and failures per cohort, suspected class and evidence, chosen change and deterministic regression, seed/order for the witness, target failure rate and verification count, and residual limitations. If a local fixture cannot reproduce the symptom, describe the missing evidence without modifying a live system.

## Primary references

- [Luo et al., An Empirical Analysis of Flaky Tests, FSE 2014](https://mir.cs.uiuc.edu/~marinov/publications/LuoETAL14FlakyTestsAnalysis.pdf)
- [Bell et al., DeFlaker: Automatically Detecting Flaky Tests, ICSE 2018](https://mir.cs.illinois.edu/~marinov/publications/BellETAL18DeFlaker.pdf)
- [Lam et al., iDFlakies, ICST 2019](https://mir.cs.illinois.edu/winglam/publications/2019/LamETAL19iDFlakies.pdf)
- [Node.js v26.14.0 CLI reference source](https://github.com/nodejs/node/blob/v26.14.0/doc/api/cli.md#--test-random-seed)
