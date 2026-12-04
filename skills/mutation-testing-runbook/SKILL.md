---
name: mutation-testing-runbook
description: Use mutation testing to check whether local software tests notice a small change to ordinary behavior, such as a calculation or boundary condition. Distinguish detected, undetected, not reached, and potentially equivalent changes before strengthening assertions.
---

# Mutation testing runbook

A mutation is a temporary single change to the code under test. An executed line is not necessarily checked by an assertion. Use mutations to learn where a test misses a meaningful difference, not to target a score.

1. Select one owned, ordinary behavior with a written expected outcome. Run the original tests first; stop if the baseline fails or is flaky.
2. Write down a single small changed expression and what output could differ. Compare original and changed versions against the **same** tests. Use isolated copies or pure functions; keep mutations out of product changes.
3. Classify using both execution and assertion evidence:
   - **Detected (killed):** a baseline-passing assertion fails because behavior differs.
   - **Undetected (survived):** the changed expression ran, but all assertions passed. Find a valid input and meaningful expected outcome before adding a test.
   - **Not reached:** no executed test hit the changed expression. Check whether the path is supported and add a scenario if it is.
   - **Possibly equivalent:** no behavior difference is known over the supported inputs. Document the domain and reasoning; do not mark a survivor equivalent merely because current tests pass.
4. Add the smallest assertion tied to the requirement. Rerun baseline and the same isolated mutation with the additional test. Record the expression, valid distinguishing input, expected and mutated outputs, and before/after classification. Treat infrastructure errors or timeouts separately; they do not establish a useful assertion.
5. Restore original code and keep the useful test. Report scope, candidate uncertainty, and remaining behavior not checked. A high mutation score does not establish complete test or product quality.

See [the local example](example.md) for a boundary assertion that finds a previously undetected change.
