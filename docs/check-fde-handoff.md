# Check a local FDE handoff

Use this optional checker with the delivery evidence from the [FDE issue template](../.github/ISSUE_TEMPLATE/fde-delivery.md). It detects missing QA evidence and a locally recorded review of the wrong commit. It does not verify the truth of evidence, contact GitHub, approve a change, or authorize a merge.

From the repository root with the Node version in [`.nvmrc`](../.nvmrc):

```sh
node scripts/check-fde-handoff.mjs handoff.json
```

Use `-` to read the same UTF-8 JSON from standard input. Example synthetic input:

```json
{
  "headSha": "1111111111111111111111111111111111111111",
  "reviewedSha": "1111111111111111111111111111111111111111",
  "reviewEvidence": "synthetic-review-record",
  "acceptanceIds": [
    "AC-1"
  ],
  "qaResults": [
    {
      "id": "AC-1",
      "status": "passed",
      "evidence": "synthetic-test-record"
    }
  ]
}
```

- `headSha` and `reviewedSha` are full 40-character lowercase Git SHAs. An exact match reports only that the two supplied values agree.
- `reviewEvidence` is a nonblank reference recorded locally. Each `qaResults` record requires its own nonblank `evidence` reference and a status of `passed`, `failed`, or `blocked`. The latter two produce a finding rather than treating the handoff as complete.
- `acceptanceIds` is a nonempty list of unique case-sensitive IDs, starting with an ASCII letter or digit and containing at most 64 letters, digits, hyphens or underscores. Record exactly one QA result per ID. Use opaque or redacted references; never put tokens or private logs in a handoff shared publicly.
- Input is limited to 256 KiB and at most 1,000 entries per list. The report emits only stable finding codes and paths into the record, never the supplied evidence, SHAs, IDs, or input filename.

Exit 0 means a complete local record, exit 1 means the input has findings such as `REVIEWED_SHA_MISMATCH`, `MISSING_QA_RESULT` or `MISSING_QA_EVIDENCE`, and exit 2 means the argument or JSON could not be read. Exit codes 0 and 1 write JSON to stdout; exit 2 writes an `invalid_input` JSON diagnostic to stderr. Continue to check actual review, CI, and branch requirements separately.

The synthetic command-line tests run offline with `node --test scripts/check-fde-handoff.test.mjs`.
