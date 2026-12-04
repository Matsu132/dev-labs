# Python Console Script Check

Compare a saved `[project.scripts]` excerpt against saved wheel `entry_points.txt` text from a project's trusted artifact preparation step.

```sh
node packages/python-console-script-check/cli.mjs packages/python-console-script-check/examples/project-scripts.toml packages/python-console-script-check/examples/entry_points.txt sample-tool
```

[PyPA project metadata](https://packaging.python.org/en/latest/specifications/pyproject-toml/#entry-points) maps this table to the [case-sensitive console_scripts group](https://packaging.python.org/en/latest/specifications/entry-points/). The optional third argument is a launcher name expected in the packaged group. The comparison ignores other wheel groups, including `gui_scripts`; it does not verify imports, wrapper generation, host PATH, or distribution authenticity.

Each input is a local UTF-8 regular file no larger than 64 KiB and 2,048 lines; symlink input files are not accepted. The source file must be an explicit single `[project.scripts]` table excerpt, not a full pyproject, with one literal key and quoted literal target per line (no escapes, multiline strings, or dotted unquoted keys; quote keys that contain dots). Names are limited to the recommended ASCII letters, numbers, periods, underscores and hyphens, at most 128 characters. Wheel input uses explicit INI group headers and single-line assignments. Target identifiers use a documented Unicode identifier subset; space around the wheel colon is ignored, as are simple historical wheel extras. No Python or TOML interpreter, installer, extraction, or network is used.

Exit **0**: clean; **1**: duplicates, missing or undeclared scripts, changed targets, absent expected launcher; **2**: bad arguments or unsupported inputs. Findings contain stable codes and 1-based line numbers, never a command name, object target, or local path.
