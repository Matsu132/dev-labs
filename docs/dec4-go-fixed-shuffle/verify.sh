#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off
run() {
  out=$("${GO_BIN:-go}" test -shuffle=123 -count=1 -v .)
  printf '%s\n' "$out" | grep '^=== RUN'
}
first=$(run)
second=$(run)
test "$first" = "$second"
test "$(printf '%s\n' "$first" | wc -l | tr -d ' ')" -eq 4
printf '%s\n' "$first"
