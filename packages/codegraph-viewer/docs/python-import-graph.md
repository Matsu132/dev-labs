# View Python imports offline

Codegraph's main CLI can explicitly scan Python source:

```sh
npm run graph -- --python /path/to/project python.json
npm run graph -- --python --fail-on-cycle /path/to/project python.html
```

Pass the source root that contains top-level Python modules and regular
packages. The default (no `--python`) still scans JavaScript and TypeScript;
this is a single-language mode, not a mixed analysis.

Python analysis recognizes UTF-8, one-physical-line ASCII import statements:
`import a.b`, `from a.b import x`, `from . import x`, and
`from ..pkg import x`, including aliases, comma lists, and from-import
wildcards. Direct imports map to scanned `.py` files or regular packages
with `__init__.py`. From-imports prefer an existing scanned submodule and
otherwise use the base module, rather than trying to resolve an attribute.
A from-import fallback to the current initializer is not counted as a
self-import. See the [Python import statement reference](https://docs.python.org/3/reference/simple_stmts.html#the-import-statement)
and [regular package rules](https://docs.python.org/3/reference/import.html#regular-packages).

Reports have existing nodes, runtime edges, cycles and unresolved diagnostics.
An unresolved absolute import whose top-level module is not in the scan is
marked `external: true` on the JSON diagnostic. This includes both standard
library and third-party modules; the checker does not try to tell them apart
or fetch them. `--fail-on-unresolved` checks local diagnostics only, and
`--exclude-dir` still skips exact directories. Reports describe static import
candidates, not runtime module resolution.

This bounded lexical mode does not execute or evaluate Python, inspect its
environment, or load modules. It does not resolve continuations, parenthesized
or semicolon-joined imports, dynamic imports, namespace packages, type guards,
conditional execution, interpreter import hooks, or non-UTF-8 source.
Comments and string bodies are skipped. Implicit package initializer side
effects are not separate edges. Symbols are not extracted. File-system and
graph limits: 20,000 directory entries, 500 Python files, 1 MiB per file,
20 MiB of source, 10,000 edges and 10,000 unresolved diagnostics.
