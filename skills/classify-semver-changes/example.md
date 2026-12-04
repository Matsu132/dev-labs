# One API, three proposed changes

Stable baseline **1.4.2** promises `formatLabel(text)` accepts a string, trims surrounding whitespace, and wraps it in brackets. Assess each proposal independently against that baseline.

| Proposed change | Evidence | Stable recommendation |
| --- | --- | --- |
| Fix an implementation that trims trailing spaces but misses leading spaces | Call shape is unchanged and `formatLabel(" Demo ")` returns the already documented `[Demo]` | Patch → 1.4.3 |
| Add an optional setting for parentheses | Existing single-argument calls still return bracketed output; the extra argument enables a new option | Minor → 1.5.0 |
| Replace the string argument with a record containing `text` | Previously supported single-string calls now fail | Major → 2.0.0 |

For a toy baseline **0.4.2**, the caller-level evidence above is still useful, but SemVer does not define a stable public API before 1.0.0. Ask what the project promises before recommending a concrete bump. This example does not assume that all initial-development projects map breaking changes to the same version component.

Run `node --test skills/classify-semver-changes/label.test.mjs` from the repository root. The test demonstrates the compatibility evidence; it is not a general version classifier.
