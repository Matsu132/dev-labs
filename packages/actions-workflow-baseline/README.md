# Actions Workflow Baseline

Checks a local, already-converted JSON snapshot of a GitHub Actions workflow. This tool does not parse YAML, inspect scripts, invoke actions, access GitHub, or check that a commit exists.

    node packages/actions-workflow-baseline/cli.mjs ./workflow-snapshot.json

Keep the workflow structure when converting to JSON (notably, preserve the string key `on`). Run on a regular local file up to 256 KiB. The checker inspects at most 250 jobs and 250 steps per job.

| Check | Meaning |
| --- | --- |
| `ACTION_REF_NOT_PINNED` | A remote repository reference in a step or a reusable-workflow job does not use a full 40-hex commit ID. The first-party namespace table is exactly `actions` and `github` (case insensitive); these are exempt by local policy, not inherently immutable. Local and container-image references are outside scope. |
| `TOKEN_PERMISSIONS_MISSING` | Neither the job nor its workflow declares permissions. A declared workflow value is inherited by jobs without an override. |
| `TOKEN_WRITE_ALL` | A workflow or job explicitly grants `write-all`. Permission maps are not assessed for job-specific necessity. |
| `TARGET_CHECKOUT_PR_HEAD` | A pull-request-target workflow explicitly requests a PR-head ref in an official checkout step. Only direct references and common pull-ref notation are recognized; the checker does not evaluate expressions or resolve indirect values. |

Reports contain codes and logical paths using job/step ordinals instead of input-controlled identifiers. No file path, reference, script, secret or arbitrary field value is echoed. Exit 0 means clean; 1 means findings; 2 means the file or arguments could not be read as a snapshot. A clean report is not a security guarantee.

See GitHub's [secure-use reference](https://docs.github.com/en/actions/reference/security/secure-use) and [workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
