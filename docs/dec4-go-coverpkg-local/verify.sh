#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
export GOPROXY=off GOSUMDB=off GOWORK=off GOTOOLCHAIN=local GOENV=off
GO_BIN=${GO_BIN:-go}
"$GO_BIN" test -count=1 -coverprofile="$d/local.out" ./consumer
"$GO_BIN" test -count=1 -coverpkg=./... -coverprofile="$d/all.out" ./consumer
grep -E '/consumer/use.go:.* 1$' "$d/local.out"
if grep -F '/helper/value.go:' "$d/local.out"; then exit 1; fi
grep -E '/helper/value.go:.* 1$' "$d/all.out"
