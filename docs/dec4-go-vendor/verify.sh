#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off
GO_BIN=${GO_BIN:-go}
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
cp -R app dep "$root"
cd "$root/app"
"$GO_BIN" mod vendor
test -f vendor/modules.txt
mv "$root/dep" "$root/dep-away"
"$GO_BIN" test -mod=vendor -count=1 .
mv "$root/dep-away" "$root/dep"
sed 's/v0\.1\.0/v0.2.0/' go.mod > next.mod
mv next.mod go.mod
if "$GO_BIN" test -mod=vendor -count=1 . > outcome 2>&1; then exit 1; fi
grep -F 'inconsistent vendoring' outcome
"$GO_BIN" mod vendor
grep -F 'example.invalid/demo-word v0.2.0' vendor/modules.txt
"$GO_BIN" test -mod=vendor -count=1 .
