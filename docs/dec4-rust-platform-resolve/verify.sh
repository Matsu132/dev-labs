#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cp -R Cargo.toml src fixture-linux fixture-windows "$d/"
cd "$d"
export CARGO_HOME="$d/cargo-home"
CARGO_BIN=${CARGO_BIN:-cargo}
"$CARGO_BIN" metadata --offline --format-version 1 --filter-platform x86_64-unknown-linux-gnu > linux.json
"$CARGO_BIN" metadata --offline --format-version 1 --filter-platform x86_64-pc-windows-msvc > windows.json
python3 - <<'PY'
import json
from pathlib import Path
for target in ("linux", "windows"):
    meta=json.loads(Path(target+".json").read_text())
    root=next(p for p in meta["packages"] if p["name"]=="fixture-app")
    assert {d["name"] for d in root["dependencies"]}=={"fixture-linux","fixture-windows"}
    entry=next(n for n in meta["resolve"]["nodes"] if n["id"]==root["id"])
    assert [d["name"] for d in entry["deps"]]==["fixture_"+target]
print("selected edges and manifest declarations matched")
PY
