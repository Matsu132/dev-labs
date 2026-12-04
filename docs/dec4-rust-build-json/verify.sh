#!/bin/sh
set -eu
original=$(cd "$(dirname "$0")" && pwd -P)
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cp -R "$original/fixture/." "$d/"
cd "$d"
export CARGO_HOME="$d/cargo-home" CARGO_TARGET_DIR="$d/target"
CARGO_BIN=${CARGO_BIN:-cargo}
"$CARGO_BIN" build --offline --message-format=json > good.jsonl 2> good-error
printf '# compile error fixture\n' > src/main.rs
if "$CARGO_BIN" build --offline --message-format=json > bad.jsonl 2> bad-error; then exit 1; fi
python3 - <<'PY'
import json
from pathlib import Path
def read(name):
    return [json.loads(line) for line in Path(name).read_text().splitlines()]
def bins(rows):
    return [row for row in rows if row.get("reason")=="compiler-artifact"
            and row["target"]["kind"]==["bin"] and row["executable"]]
good=read("good.jsonl")
assert len(bins(good+[{"reason":"future-diagnostic","executable":"not-an-artifact"}]))==1
assert any(r.get("reason")=="compiler-artifact" and r["target"]["kind"]==["lib"]
           and r["executable"] is None for r in good)
assert good[-1]=={"reason":"build-finished","success":True}
bad=read("bad.jsonl")
assert bad[-1]=={"reason":"build-finished","success":False}
assert any(r.get("reason")=="compiler-message" for r in bad) and not bins(bad)
print("artifact and build completion signals matched")
PY
