#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off
"${GO_BIN:-go}" list -e -json ./good ./bad | python3 -c '
import json, sys
data=sys.stdin.read().lstrip()
rows={}
while data:
    obj,size=json.JSONDecoder().raw_decode(data)
    rows[obj["Name"]]=obj
    data=data[size:].lstrip()
assert set(rows)=={"good","bad"}
assert not rows["good"].get("Incomplete", False)
assert not rows["good"].get("Error") and not rows["good"].get("DepsErrors")
assert rows["bad"].get("Incomplete") is True
assert rows["bad"].get("Error") or rows["bad"].get("DepsErrors")
print("complete and incomplete package objects distinguished")'
