# ADR 002: Generate a separate searchable guide

- Status: Accepted
- Supersedes [ADR 001](001-inline-index.md)
- Implementation: Not yet implemented in this synthetic example

## Context and criteria

The same synthetic fixture produced 70 KiB and 71 KiB of HTML in two independent builds, crossing the 64 KiB trigger in ADR 001. Those measurements are illustrative inputs, not actual benchmark results. Keep the ordinary local guide usable as one file without needing search artifacts, and retain an offline search option.

## Options and decision

- Keep the inline index in the ordinary guide: best search convenience, but repeatedly exceeds the file-size target.
- Move the index to a sidecar read by the ordinary guide: lighter HTML, but couples normal use to a second file or local loader behavior.
- Generate a lightweight ordinary guide plus a separate standalone searchable variant: keeps ordinary reading self-contained and preserves opt-in offline search.

Accept the third option for the toy project. The downside is duplicated generated content and a two-file distribution for people who want both variants. The ordinary guide still works as a single file, as intended under ADR 001.

## Revisit trigger

After the next guide change, the docs maintainer reviews both synthetic outputs. Revisit if the ordinary guide exceeds 64 KiB in two clean builds or local offline procedures can no longer use the searchable variant.
