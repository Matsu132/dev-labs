# Rename a toy label API call

Rename direct calls bound to the owned label renderer from `formatBadge` to `renderBadge` in one toy file. Leave a same-named function from another binding and plain text untouched. The test uses hand-written, inert records depicting already-resolved sites. It does not parse or execute candidate source.

Expected preview for `card.js`:

```diff
- formatBadge("Demo")
+ renderBadge("Demo")
```

`other.js` has a same-named call bound elsewhere, and `notes.md` mentions the old name as text. Both remain unchanged. The demo verifies the preview leaves the inputs untouched, applies only its approved in-memory edit, checks output parity with two owned toy functions, and expects zero edits in a second preview. A real rename still needs the tool's actual binding and import checks, and focused tests in the changed package.

From the repo root: `node --test skills/dry-run-api-rename/rename.test.mjs`.
