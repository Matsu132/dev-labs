# Worked example: the completed counter falls short

This example is an illustrative evidence record, not observed test output. The inputs are synthetic task labels in an offline test of an owned worker pool. The pool returns 100 acknowledgements, but one schedule leaves the final counter at 99; the counter never contains user data.

| Step | Illustrative record |
| --- | --- |
| Preserve | Fixture F1, build A with matching local symbols, two workers, seed 17, expected count 100, observed count 99. No dump exists or is needed. |
| Instrument | Run the normal test in a separate concurrency-instrumented build. Save only the test name and whether a diagnostic appeared; do not infer there is no race from a green run. |
| Explain | Inventory acknowledgement and counter updates. Check which state transition should make a completed task visible to both observers; verify that the synchronization actually covers that transition. |
| Verify | On build B, rerun F1 under the same instrument and ordinary build; record counts and findings. Repeat the predeclared four harmless scheduling seeds with two worker counts, five times per combination (40 runs). Record passes, failures, and any skipped combinations. |
| Regress | Add a deterministic assertion that the final completion count equals acknowledged tasks after all workers finish. |

For a retention hypothesis, use equal-size batches of generated placeholders and compare retained object counts after each idle checkpoint. An illustrative sequence of 20, 20, 20 indicates a plateau over those batches, not evidence that all workloads are leak-free.
