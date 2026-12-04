# Decide what a Skill can finish without a reference

The [Agent Skills specification](https://agentskills.io/specification#progressive-disclosure) keeps the main instructions in `SKILL.md` and moves detail into separate files. That organization does not make a missing decision rule optional. Keep the reusable core in the body. When a reference is the only source for a specific decision, withhold that decision and say what is still unverified.

## Compare two requests without opening any reference

Read the same [example Skill body](examples/meeting-note/SKILL.md) and assume both bundled references are unavailable. Both requests supply the same fictional facts: Rina will order markers on Friday.

| Request | What the body can finish | What must remain unverified |
| --- | --- | --- |
| “Write a standard handoff note.” | Complete: “Next action: Rina will order markers on Friday.” The style examples are optional. | Nothing; no approved heading was requested. |
| “Write a handoff note using the approved exhibit heading.” | Draft: “Next action: Rina will order markers on Friday.” | “Approved exhibit heading unverified; the heading reference was unavailable.” Do not guess the heading or call this complete. |

The main task and supplied facts stay fixed. Only the second request requires a decision whose evidence is stored in a reference. If the reference is not available, the example does not try to fetch it or substitute a guessed answer.

## Check the authored fixture

With the existing TypeScript toolchain already available, run the repository's static linter from the root:

```sh
npm --prefix packages/agent-skill-lint run build
node packages/agent-skill-lint/bin/lint-skill.mjs docs/skill-optional-reference-fallback/examples/meeting-note
```

Lint verifies the authored file and bundled reference paths; it does not run the Skill or establish whether a host can access the references. The table above is the manual check of the unavailable-reference behavior.
