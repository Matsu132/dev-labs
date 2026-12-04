#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off CGO_ENABLED=0
GO_BIN=${GO_BIN:-go}
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
root=$(cd "$root" && pwd -P)
for id in a b; do
  mkdir "$root/$id"
  cp go.mod main.go "$root/$id/"
  (cd "$root/$id" && "$GO_BIN" build -buildvcs=false -o plain . &&
    "$GO_BIN" build -buildvcs=false -trimpath -o trimmed .)
  test "$("$root/$id/plain")" = "$root/$id/main.go"
  test "$("$root/$id/trimmed")" = "example.invalid/trimpath/main.go"
done
printf '%s\n' 'both build roots matched the expected paths'
