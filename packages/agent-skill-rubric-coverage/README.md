# Agent Skill rubric coverage

Compare a saved synthetic expected check-ID inventory with one saved synthetic judgment list. [OpenAI's Skill eval guide](https://developers.openai.com/blog/eval-skills#a-small-rubric-schema) demonstrates check identifiers and Boolean judgments. This tool verifies structural coverage only, not which checks passed or whether a score is correct.

```sh
npm test
node src/cli.mjs examples/rubric.json examples/judgments.json
```

The first local JSON file uses `{"checks":[{"id":"title-present","required":true}]}`; the second uses `{"checks":[{"id":"title-present","pass":true}]}`. IDs are case-sensitive, portable ASCII, and at most 128 characters. Flags must be Boolean. Extra fields including notes, aggregate scores, evidence and paths are ignored; they never affect matching and are never printed. A recorded false value still counts as covering its expected check.

Unique exact IDs on both sides count as matched. Missing optional rows produce informational `OPTIONAL_CHECK_OMITTED`; missing required rows produce `MISSING_REQUIRED_CHECK`. Unknown judgment rows and duplicate rubric/judgment rows have separate codes; duplicates block pairing. Output includes only count, codes, fixed side, and zero-based row positions. Exit 0 clean or optional omissions only, 1 required gaps/unknown/duplicates, 2 invalid input. Each file must be regular UTF-8 JSON, up to 256 KiB and 1,000 rows. No models, semantic grading, score arithmetic, reading referenced files, or external operations.
