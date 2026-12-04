#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOWORK=off CGO_ENABLED=0
report=$(go test -count=1 -v .)
printf '%s\n' "$report"
printf '%s\n' "$report" | grep -q '^--- PASS: Example_ordered '
printf '%s\n' "$report" | grep -q '^--- PASS: Example_unordered '
if printf '%s\n' "$report" | grep -q '=== RUN *Example_compileOnly'; then
  printf '%s\n' 'unexpected execution of compile-only example' >&2
  exit 1
fi
