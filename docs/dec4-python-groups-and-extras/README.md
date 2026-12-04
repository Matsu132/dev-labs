# Separate development dependency groups from published extras

[Dependency Groups](https://packaging.python.org/en/latest/specifications/dependency-groups/) define local tooling under `[dependency-groups]`; `{include-group = "name"}` references another development group. The normalized comparison below folds case and runs of `-`, `_`, or `.`.

| Where the same synthetic requirement is declared | Consumer-facing metadata |
| --- | --- |
| `[dependency-groups]` | Development-only: no published extra |
| `[project.optional-dependencies]` | Consumer opt-in: `Provides-Extra` and a corresponding conditional requirement |

The fixture parses TOML and compares the declarations. It does not build distribution metadata, install a tool, or run a backend. Requires Python 3.11+.

Run from the repository root: `python3 -I docs/dec4-python-groups-and-extras/verify.py`.
