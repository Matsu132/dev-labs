---
name: review-git-mailmap
description: Draft a Git mailmap from explicitly approved aliases to clean up contributor display names without rewriting commits. Verify canonical and raw author fields with fictional data in a disposable repository.
---

# Review Git mailmap display mappings

1. Identify the reporting problem and the authorized aliases. Similar names or email prefixes are not proof of one person. Use only aliases explicitly confirmed by maintainers and contributors; leave uncertain or unapproved mappings out. Do not collect or expose personal addresses, and use fictional examples while working out the format.
2. Draft a narrow rule. Git mailmap supports a canonical name and email alongside an original name and email, letting a rule limit the mapping to that exact pair under Git's matching rules. Avoid broad email-only rules when the original identities could be shared or ambiguous.
3. Verify candidate entries locally. Compare `git log --format='%an <%ae>'` for stored author fields and `git log --format='%aN <%aE>'` for mailmap-aware output. Use `git check-mailmap` for individual approved identities. Include a separate name/address that must not be folded in. Do not dump real author data into public reports.
4. Keep the raw/canonical distinction explicit. A mailmap affects the display of commands honoring it; it does not rewrite stored commits. Some tools need a setting or use different display logic. Never infer universal display behavior from one command, and never amend or rewrite history to make a display report agree.
5. Return the draft mappings and the verified display evidence. Do not update the real repository, publish identities, or contact any contributors in this runbook.

See [the synthetic history](example.md) and [official gitmailmap documentation](https://git-scm.com/docs/gitmailmap).
