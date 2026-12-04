# Synthetic numeric sorting example

The supported input is an array of small signed integers. Compare an ordinary
numeric comparator with an intentionally wrong lexicographic comparator.
The property checks numeric order, multiset preservation and input immutability
independently. The finite generator covers empty/singleton, repeats, negative
numbers and different digit lengths. It is intentionally deterministic; it
does not estimate error probabilities or simulate a random library.

From the repository root on pinned Node 26:

```sh
node --test skills/property-testing-runbook/sorting.test.mjs
```

The intentionally wrong version hits a repeatable ordering failure. The
example records a one-based case ordinal and shrinks by deleting values only
while the same property failure remains. A separate ordinary regression pins
`[2, 10]` to `[2, 10]`: the wrong implementation returns `[10, 2]`. The
generator checks broader behavior even after the regression passes.

For projects already using a property framework, keep the failure's actual seed
and replay path, case count, and library version with the test revision. Do not
copy the toy ordinal into the framework.
