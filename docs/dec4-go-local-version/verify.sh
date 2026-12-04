#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off
GO_BIN=${GO_BIN:-go}
test "$("$GO_BIN" version | awk '{print $3}')" = go1.25.5
(cd match && "$GO_BIN" list .)
if out=$(cd mismatch && "$GO_BIN" list . 2>&1); then
  echo 'expected a newer Go requirement to fail' >&2
  exit 1
fi
printf '%s\n' "$out" | grep -F 'go.mod requires go >= 1.26.0'
