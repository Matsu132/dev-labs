# ADR 001: Keep an index inline in the static guide

- Status: Superseded by [ADR 002](002-split-index.md)
- Scope: Generated local guide, delivery format only

## Context and criteria

A synthetic tool generates a static guide with a small searchable index. The first read should work from a single file; a normal printed guide should not need the index. Evaluate generated HTML size and offline file handling with the repository's toy fixture.

## Options and decision

- Inline the index: immediate local use with one file, but every reader receives all index bytes.
- Sidecar index: smaller base file, but two files must travel together and local loaders may impose limitations.

At acceptance, choose inline because the fixture produces 18 KiB and one-file portability is the dominant constraint. The ongoing downside is that index growth raises the initial file size even when nobody searches.

## Revisit trigger

The docs maintainer should re-evaluate if the fixed fixture produces more than 64 KiB of HTML in two clean builds. The synthetic trigger was later met; see the successor for the decision, not for evidence of deployment.
