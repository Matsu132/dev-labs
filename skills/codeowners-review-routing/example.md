# Four-path routing example

The following block is inert sample text, not a CODEOWNERS file to install. The owner emails use the reserved `example.invalid` domain and cannot be real team mentions.

```text
/app/ frontend@example.invalid
/app/widgets/ ui@example.invalid accessibility@example.invalid
/docs/ writers@example.invalid
```

| Path | Matching rules in order | Effective owners |
| --- | --- | --- |
| app/main.ts | /app/ | frontend@example.invalid |
| app/widgets/button.ts | /app/, /app/widgets/ | ui@example.invalid, accessibility@example.invalid |
| docs/guide.md | /docs/ | writers@example.invalid |
| scripts/check.mjs | None | None |

The widget match replaces the broad application rule. Its two owners are on the same line, not separate competing lines. The unmatched script would need a human reviewer if the project wants one. The example validates pattern precedence within a single file; it does not verify permissions, branch protection, or real notifications.

Run `node --test skills/codeowners-review-routing/example.test.mjs` from the repository root.
