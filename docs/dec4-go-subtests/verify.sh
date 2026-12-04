#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOPROXY=off GOSUMDB=off GOWORK=off GOTOOLCHAIN=local GOENV=off
GO_BIN=${GO_BIN:-go}
all=$("$GO_BIN" test -count=1 -v -run '^TestRoute$' .)
plain=$("$GO_BIN" test -count=1 -v -run '^TestRoute$/^plain route$' .)
north=$("$GO_BIN" test -count=1 -v -run '^TestRoute$/^Region$/^North$' .)
printf '%s\n' "$all" | grep -F '=== RUN   TestRoute/Region/South'
printf '%s\n' "$plain" | grep -F '=== RUN   TestRoute/plain_route'
printf '%s\n' "$north" | grep -F '=== RUN   TestRoute/Region/North'
if printf '%s\n' "$plain" | grep -F 'TestRoute/Region/'; then exit 1; fi
if printf '%s\n' "$north" | grep -E 'TestRoute/(plain_route|Region/South)'; then exit 1; fi
