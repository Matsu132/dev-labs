#!/bin/sh
set -eu
original=$(cd "$(dirname "$0")" && pwd -P)
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cp -R "$original/fixture/." "$d/"
cd "$d"
export GOPROXY=off GOSUMDB=off GOWORK=off GOTOOLCHAIN=local GOENV=off
GO_BIN=${GO_BIN:-go}
"$GO_BIN" build -buildvcs=false -o fixture .
"$GO_BIN" version -m -json fixture > saved.json
os=$("$GO_BIN" env GOOS)
arch=$("$GO_BIN" env GOARCH)
python3 - "$os" "$arch" <<'PY'
import json, sys
from pathlib import Path
obj=json.loads(Path("saved.json").read_text())
settings={x["Key"]:x.get("Value","") for x in obj["Settings"]}
assert obj["GoVersion"]=="go1.25.5" and obj["Main"]["Path"]=="example.invalid/buildinfo"
def matches(os,arch):
    return (settings.get("GOOS"),settings.get("GOARCH"))==(os,arch)
assert matches(*sys.argv[1:]) and not matches("unsupported",sys.argv[2])
print("version, module and target match")
PY
