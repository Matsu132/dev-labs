#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
export GOPROXY=off GOSUMDB=off GOWORK=off GOTOOLCHAIN=local GOENV=off
"${GO_BIN:-go}" test -count=1 -json . > "$d/events.jsonl"
python3 - "$d/events.jsonl" <<'PY'
import json,sys
from pathlib import Path
rows=[json.loads(x) for x in Path(sys.argv[1]).read_text().splitlines()]
terminal = {"pass","skip","fail"}
cases={r["Test"]:r["Action"] for r in rows if r.get("Test") and r["Action"] in terminal}
packages=[r["Action"] for r in rows if not r.get("Test") and r["Action"] in terminal]
assert cases=={"TestPass":"pass","TestSkip":"skip"}
assert packages==["pass"]
assert any(r["Action"]=="output" and "FAIL" in r.get("Output","") for r in rows)
print("case outcomes and package termination matched")
PY
