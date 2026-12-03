# AGENTS.md

Scope: this repository only. Follow the owner's newer instructions if they change the workflow. This file documents how to work; it does not schedule jobs or grant access.

## Goal and operating limits

- Work in Dot, Codex, and GitHub. Do not add AWS, paid runners, subscriptions, usage top-ups, or other new costs.
- For GitHub Actions, use only standard GitHub-hosted runners in this public repository. Do not enable metered products, larger runners, paid add-ons, Codespaces, or billing changes. Stop any step whose incremental cost cannot be verified as zero; keep working on free alternatives.
- Aim for 100 cumulative distinct PRs by the end of 2026-12-05 JST. Count open, closed, and merged PRs once (not issue numbers), excluding PRs authored by Dependabot from the 100-PR goal. Report eligible merges and Dependabot totals separately. Keep doing substantive work toward 100 if the date passes, unless the owner stops it. Do not pad the count with empty, duplicate, or artificially split changes.
- Use public primary sources for marketing research and evidence-based improvements to this repository. No third-party outreach, ads, or announcements. GitHub Pages is the approved public catalog. Do not publish tags, GitHub Releases, packages, or new deployments without separate authorization.
- Use a separate branch and the normal PR path. Do not push directly to main, force through a protection rule, skip CI, or expose credentials, personal data, or internal notes in a public change.

## FDE handoffs and cadence (JST)

Keep the roles distinct: consulting identifies the problem and audience; requirements record scope and acceptance criteria; high-level design chooses boundaries and tradeoffs; detailed design records interfaces, failure cases and test plan; implementation changes one bounded area; QA verifies actual entry points; an independent Codex review checks the latest diff; the operator verifies merge gates. Release preparation is separate from publication.

| Time | Work |
| --- | --- |
| Every hour at :00 | Check existing PRs, fix actionable findings when appropriate, and merge those that meet the gates below. |
| Start at :10, finish by :15 | Research a current competitor/user signal using primary sources; hand off one useful candidate, evidence, and a success criterion to the build slot. Do not post externally. |
| Every hour at :30 | Implement and validate independently useful changes. Aim for two new PRs per slot, up to three only if ready. |
| Every hour at :45 | Check the latest head's tests, CI, dependency/security audits, and reviews. If clean, leave it alone. Fix verified findings on the existing branch and obtain a new Codex review on the new head. |

If the automatic Codex review is already queued, running, or complete for the new SHA, do not duplicate it. Otherwise request one re-review after allowing the automatic trigger time to start. Do not spam retries if limited. While Codex reviews are unavailable, stage locally verified changes on separate branches and continue no-cost research and QA. Do not open review-triggering PRs during an announced cooldown, buy additional capacity, or replace required review with an unchecked merge. Do not treat a stale review or an absent CI run as a pass. Security checks are defensive: standard audits, static checks, and synthetic regression inputs, not exploit or intrusion testing.

## Marketing Issue lifecycle

1. When a public primary source or a repeated user problem points to a concrete feature, check open and closed Issues, active PRs, and current main for an equivalent. If none exists, file a dev-labs Issue with the problem, evidence, acceptance criteria, and exclusions. Market observations without an actionable change stay in the research notes. Do not count Issues as PRs.
2. Use the Issue as the implementation brief. Check the current assignee/PR before starting. Link the implementation PR to that Issue; a partial PR should reference it without using a closing keyword.
3. When all criteria are met, use a supported closing keyword (for example, `Closes #123`) in the PR description with the repository default branch as its base. [GitHub documents when this closes an Issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue).
4. After the merge, confirm the linked Issue is closed. If automatic closure did not happen, close only that exact Issue after verifying the merged change satisfies its complete scope. Leave unmerged, partial, or unrelated Issues open.

## Runtime, CI, and merge gates

- Use the latest official stable Node.js 26 LTS for development and CI. `.nvmrc` pins the exact release shared by all workflows; manifests require Node.js 26.14.0 or a later 26.x release. At the 2026-12-03 checkpoint the pin is [26.14.0 LTS](https://nodejs.org/en/blog/release/v26.14.0). Do not switch release lines or use a prerelease without owner direction. Align Node API types with the supported runtime.
- Prefer the latest stable TypeScript 7 for builds and type checking. While `typescript-eslint` still requires TypeScript below 6.1, use a compatible version for lint only. See [PR #47](https://github.com/Matsu132/dev-labs/pull/47) for the tested explicit TS 7 compiler alias and TS 6 lint peer. Declare Node types explicitly with `compilerOptions.types` where needed.
- Confirm latest head SHA, then verify applicable CI (install, lint, type check, tests, build/CLI smoke checks and dependency/security audits as configured), all mandatory GitHub protections, and a completed independent Codex review on that SHA with no unresolved findings. A docs-only PR with no applicable/required CI is not a CI failure. A Codex summary is not a GitHub formal approval; the owner accepts a clean latest-head Codex review in this repo, but any required GitHub approval still applies. Merge through GitHub with an expected head SHA. Never self-approve or bypass branch settings.
- If a dependent PR already carries the shared fix, sequence the merges and rerun checks on the new head instead of removing a failing check. Avoid force installs and legacy peer-dependency flags.

## Failure history and follow-up

Record evidence as: PR/run, commit, first failing step, cause, and verified result. Mark historical failures separately from the latest head; GitHub keeps old failed runs even after a fix. Initial audit: 2026-12-03 JST, 23 open PRs and 21 failed Actions runs available, grouped below.

| Category | Evidence | Action |
| --- | --- | --- |
| Open: npm dependency resolution | [#16 Codegraph Viewer](https://github.com/Matsu132/dev-labs/actions/runs/45828513530), [#21 Result Contract Check](https://github.com/Matsu132/dev-labs/actions/runs/46145062553), [#26 Annotation Behavior Check](https://github.com/Matsu132/dev-labs/actions/runs/46433266798), [#39 Resource Route Check](https://github.com/Matsu132/dev-labs/actions/runs/47039283242). All hit `ERESOLVE`: TS 7.0.2 is outside the lint peer range. | Don't merge as-is. Use the verified split from #47 and run all applicable checks. |
| Open: shared dependency audit | [#46](https://github.com/Matsu132/dev-labs/actions/runs/47043371779) and its [second failing run](https://github.com/Matsu132/dev-labs/actions/runs/47043363208): root lockfile had affected `cross-spawn` 7.0.6. | Apply the shared lockfile fix from #42 after it merges, then rerun CI on the new head. |
| Fixed on the PR branch: dependency audit | [#42 failure](https://github.com/Matsu132/dev-labs/actions/runs/47039286205) and [second run](https://github.com/Matsu132/dev-labs/actions/runs/47039268472): [cross-spawn advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). | Updated to 7.1.0; [Tool Pin](https://github.com/Matsu132/dev-labs/actions/runs/47042741548) and [Catalog Lint](https://github.com/Matsu132/dev-labs/actions/runs/47042741553) both passed without weakening audit. |
| Historic builds: Tool Pin and Catalog Lint | Ten unlinked install failures and two type-check failures in early TS 7 upgrades. [Tool Pin peer conflict](https://github.com/Matsu132/dev-labs/actions/runs/45822905001), [Catalog Lint peer conflict](https://github.com/Matsu132/dev-labs/actions/runs/45164926841), [Catalog Lint missing Node types](https://github.com/Matsu132/dev-labs/actions/runs/45167513348). | Separate compiler and lint peer; set `types: ["node"]` where required. The same Node-types correction was verified in [#47 CI](https://github.com/Matsu132/dev-labs/actions/runs/47044479091). |
| Historic non-CI blockers | [#23](https://github.com/Matsu132/dev-labs/pull/23) had README and Dependabot conflicts; resolved on the PR branch, retested and merged. [#36](https://github.com/Matsu132/dev-labs/pull/36) previously hit a Codex quota limit; later review succeeded. | Verify conflicts and current-head review separately. Don't call either a failing test. |
