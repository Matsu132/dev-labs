#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
cp -R Cargo.toml README.md shared local "$root/"
cd "$root"
export CARGO_HOME="$root/cargo-home"
meta=$("${CARGO_BIN:-cargo}" metadata --format-version 1 --no-deps --offline)
printf '%s\n' "$meta" | python3 -c '
import json, sys
from pathlib import Path
root=Path.cwd().resolve()
packs={p["name"]:p for p in json.load(sys.stdin)["packages"]}
for name,expected in {"fixture-shared-readme":"README.md", "fixture-local-readme":"local/README.md"}.items():
    item=packs[name]
    path=(Path(item["manifest_path"]).parent / item["readme"]).resolve()
    assert path == root / expected, (name, item["readme"])
print("workspace and member README resolved to their intended fixture paths")'
