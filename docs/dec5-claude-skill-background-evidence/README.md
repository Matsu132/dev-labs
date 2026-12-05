# Interpret saved Skill background-transition evidence

[Claude Code v2.1.337](https://github.com/anthropics/claude-code/releases/tag/v2.1.337) describes moving an already running Skill to the background from Desktop, cloud, or Remote Control, except through third-party providers. It describes the frontmatter value `background: false` as keeping the Skill in the conversation.

This example keeps four facts separate: the authored setting, whether the documented release covers the recorded surface and provider, whether the control was observed, and whether a transition outcome was observed. Neither an omitted setting nor a visible control proves a successful transition. An unobserved control is not a proven absence. Recorded outcomes are evidence about that run only, not proof of a general host policy. An excluded surface or provider is outside the cited release note, not evidence of runtime impossibility.

Fixtures supply already-decoded frontmatter and synthetic observations. Only v2.1.337 is attributed to this release note; other versions are unknown rather than assumed to behave alike. The example is not a YAML parser, Skill runner, host config editor, or [portability checker](../../packages/agent-skill-portability/).

Run `node --test docs/dec5-claude-skill-background-evidence/check.test.mjs` from the repository root. No accounts, network, settings changes, Skill execution, or dependencies are needed.
