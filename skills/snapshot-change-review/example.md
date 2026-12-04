# Toy release card snapshot review

Requirement: relabel the header from “Release draft” to “Release preview”. The date must remain visible in the same ISO format. Fix the clock to 2030-01-02 UTC and run twice before deciding.

| Case | Observed diff | Decision |
| --- | --- | --- |
| Header is relabeled; date stays | Header text only | Accept: update this case's expectation |
| Header is relabeled; date disappears | Header text and removed date | Reject: restore date before updating the expectation |

Evidence record: `release card / preview title`; approved diff `Release draft` → `Release preview`; timestamp fixture `2030-01-02T12:00:00.000Z`; unchanged date line `Date: 2030-01-02`. If the date disappears, record the failed invariant and leave the saved value alone.

Run `node --test skills/snapshot-change-review/release-card.test.mjs` from the repository root. The tests compare inert strings and never write snapshots. In a real Jest repository, follow the project's existing runner; [Jest's updating snapshots guidance](https://jestjs.io/docs/snapshot-testing#updating-snapshots) illustrates restricting updates by test name.
