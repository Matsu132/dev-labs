# Five toy changes from a label renderer

| Candidate | Evidence | Changelog decision |
| --- | --- | --- |
| Add compact preview | Confirmed: reader can select a compact preview | Added |
| Save the last selected paper size | Confirmed: next visit preserves the selection | Changed |
| Keep empty labels in preview | Confirmed: preview no longer omits intentional blanks | Fixed |
| Rename an internal parser helper | Confirmed: no user-visible change | Omit as internal |
| Export SVG | Proposed only; delivery unconfirmed | Hold outside the changelog |

Unreleased draft:

```markdown
## [Unreleased]

### Added
- Preview labels in a compact layout.

### Changed
- The renderer remembers your last selected paper size.

### Fixed
- Preview no longer skips intentionally blank labels.
```

If maintainers confirm that exact scope for the imaginary release `1.8.0` on July 2, 2030, the prepared draft becomes:

```markdown
## [Unreleased]

## [1.8.0] - 2030-07-02

### Added
- Preview labels in a compact layout.

### Changed
- The renderer remembers your last selected paper size.

### Fixed
- Preview no longer skips intentionally blank labels.
```

These are inert samples, not a release or a claim about an existing project. Run `node --test skills/write-user-changelog/example.test.mjs` from the repository root to verify the example scope is carried forward without either omitted item.
