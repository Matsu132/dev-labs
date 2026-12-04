# Check a toy date formatting example

Use the generated instant `2030-01-02T23:15:00.000Z`. The documented example produces:

<!-- expected-output:start -->
```text
Guide updated: 2030-01-02
```
<!-- expected-output:end -->

From the repository root, run `node --test skills/verify-docs-examples/format-date.test.mjs`. The test reads only the marked expected output as text from this file. It never executes Markdown or starts a service.

| Version | Actual output | Result |
| --- | --- | --- |
| Before, prints the entire fixed timestamp | `Guide updated: 2030-01-02T23:15:00.000Z` | Rejected by exact output comparison |
| After, formats the date in UTC | `Guide updated: 2030-01-02` | Matches |

The expected behavior is a date-only UTC line. Keep the instant fixed, and verify the fixed version against the same expected block. The exercise does not test locale-specific display or machine clock behavior.
