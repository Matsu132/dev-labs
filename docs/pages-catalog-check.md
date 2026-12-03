# Check a saved Pages catalog offline

Run against a checkout of the source branch and a **local saved copy**
of the dev-labs Pages `docs/index.html`:

```sh
node scripts/check-pages-catalog.mjs . /path/to/saved-pages-index.html
node --test scripts/check-pages-catalog.test.mjs
```

The checker does not fetch URLs, read a deployment, rewrite the catalog or
publish anything. No install or tokens are required. Use Node.js 26 LTS.

Eligible package entries are explicit top-level README bullets with a
`packages/<id>/README.md` link. Eligible skill entries are explicit bullets in
`skills/README.md` linking to `<id>/SKILL.md`. IDs use lowercase letters,
digits and hyphen separators; package and skill IDs are separate categories.
A real file alone does not make an entry eligible. Only list files intended
for the public catalog, not draft or internal tools.

The saved HTML is the repository's current static layout, not a general web
page audit. Each `packages` or `skills` section must occur exactly once; every
article card has one heading link to the corresponding document on this
repository's GitHub main branch. Introductory and other out-of-section links
are ignored. Targets resolve in the supplied checkout and must be regular,
non-symlink files. The saved HTML and each README are bounded to 1 MiB.

Exit 0 means the catalog is consistent, 1 reports drift or an invalid
individual card, and 2 means the input could not be checked. JSON findings
name a stable code, optional repository-relative target and zero-based card
position (packages, then skills). No report includes input file paths.
