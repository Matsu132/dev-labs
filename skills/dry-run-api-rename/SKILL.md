---
name: dry-run-api-rename
description: Preview and stage a mechanical API call rename in owned code. Define exact eligible bindings and exclusions, inspect a dry-run diff, validate a small batch, and check that a second pass makes no changes.
---

# Dry-run an API rename

1. **Define the intended change.** Record the old and new callable, how to identify the old binding, and where the replacement is supported. Record directory and file exclusions, generated files, comments, strings, unrelated same-named functions, and uncertain dynamic references. Follow the repository's existing parser or rewrite tooling; a plain text match does not establish ownership of a call.
2. **Preview without writes.** Start from a known baseline with an isolated working copy. Use the existing rewrite tool's dry-run mode or compute candidate edits in memory. Review eligible call sites, skipped cases and reasons, and the exact diff. If the tool cannot resolve a binding or an edit leaves the intended scope, stop and inspect rather than guessing.
3. **Apply a small verified batch.** Choose one package or similarly bounded set. Verify the new callable has the same intended behavior in that batch, run focused tests, and compare the applied diff to the preview. Inspect excluded examples too. No incidental formatting changes should be required.
4. **Run again.** Re-run the exact preview on the changed batch and expect an empty diff. Review expected residual old names separately from accidental misses; zero changed lines do not prove every intended site migrated.
5. **Record and continue.** Save the scope, examples of approved and excluded changes, tests, diff evidence, and remaining work. If behavior changed or unrelated edits appeared, revert only your isolated batch before broadening scope.

See the [inert worked example](example.md). [OpenRewrite's Maven plugin guide](https://docs.openrewrite.org/reference/rewrite-maven-plugin) illustrates separate preview and apply modes; no Maven plugin is needed by this example.
