# Three toy file types

The practice repository contains a text script, an old reader's text input, and an inert binary blob.

```text
*.sh text eol=lf
*.legacy text eol=crlf
*.bin -text
```

| Path | Effective `text` | Effective `eol` | Rationale |
| --- | --- | --- | --- |
| scripts/print.sh | set | lf | Toy Unix script expects LF |
| reader/title.legacy | set | crlf | Toy older reader expects CRLF in the working tree |
| samples/pixel.bin | unset | unspecified | Git line-ending conversion should leave raw bytes alone |

For example, `git check-attr text eol -- reader/title.legacy` reports `text: set` and `eol: crlf`. That does not inspect or change any file bytes. The included test asks Git for these attributes in a new temporary repository and verifies the three synthetic files are unchanged. An actual line-ending normalization, if authorized, belongs in a separate change with its own byte-level checks.

Run `node --test skills/choose-git-line-endings/attributes.test.mjs` from the repository root. Requires the already-installed Git executable; no staging or network is used.
