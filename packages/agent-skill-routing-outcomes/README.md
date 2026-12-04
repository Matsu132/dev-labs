# Agent Skill routing outcomes

Aggregate already saved synthetic Boolean routing outcomes. The [Agent Skills description evaluation guide](https://agentskills.io/skill-creation/optimizing-descriptions) distinguishes requests that should trigger from requests that should not. This offline CLI compares supplied expectations to supplied observations only; it does not run an agent, interpret a query, alter a description, or predict whether anything will trigger.

```sh
npm test
node src/cli.mjs examples/expected.json examples/observed.json
```

Expected file: `{"cases":[{"id":"sample","should_trigger":true}]}`. Observed file: `{"observations":[{"id":"sample","triggered":false}]}`. IDs match exactly and type-sensitively; use a safe integer or a 1–128 character ASCII identifier (digits, letters, dot, hyphen, underscore). Only unique exact pairs count. Duplicate expected or observed IDs, unknown observations, and unobserved expectations are separate diagnostics with zero-based indexes; duplicate rows are never guessed or counted. Numeric and string IDs are distinct. Inputs accept no prompt text or extra fields.

The four counts are true positive, false positive, true negative, and false negative. Accuracy, precision, recall, false-positive rate and false-negative rate include both numerator and denominator. A zero denominator gives `null`, not a perfect or failed rate. Unmatched rows never enter denominators. The summary is descriptive only; it gives no statistical inference or quality threshold. Valid boolean disagreements affect counts, not exit status.

The CLI reads exactly two explicit regular UTF-8 JSON files, up to 256 KiB and 2,000 rows each. Output contains counts and fixed codes, sides and row indexes, never input names, IDs or file paths. Exit 0 is a complete valid comparison, exit 1 reports coverage/ID findings, and exit 2 means invalid input. No dependencies, models, network or paid services.
