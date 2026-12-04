# Toy invoice subtotal

For supported nonnegative integer item counts, a handling fee of 5 applies to 10 or more items; subtotal is 3 per item. The receipt reports 0 for zero items.

| Temporary change | Initial observation (inputs 9 and 11) | Outcome |
| --- | --- | --- |
| Fee 5 → 6 | Input 11 returns 39 instead of 38 | Detected |
| Fee threshold >= 10 → > 10 | Comparison runs; both existing assertions pass | Undetected |
| Zero-items return 0 → 1 | Neither input enters that return branch | Not reached |
| Fee threshold >= 10 → > 9 | For integers these comparisons agree; a sample is not proof | Possibly equivalent based on the stated domain |

Add `subtotal(10) === 35`: the original returns 35, the undetected threshold mutation returns 30. Reclassify that mutation as detected. Do not keep any mutation in the implementation. Nothing in this sample connects to services or changes test expectations automatically.

Run `node --test skills/mutation-testing-runbook/subtotal.test.mjs` from the repository root. The toy uses isolated functions rather than a framework. See [Stryker's mutation states and metrics](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/) for framework terminology.
