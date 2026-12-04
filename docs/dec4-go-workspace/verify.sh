#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off CGO_ENABLED=0
GOWORK="$PWD/go.work" go test ./client
printf '%s\n' 'workspace: pass'
if result=$(cd client && GOWORK=off go test -mod=readonly ./... 2>&1); then
  printf '%s\n' 'unexpected standalone success' >&2
  exit 1
fi
case "$result" in
  *"missing go.sum entry"*|*"module lookup disabled by GOPROXY=off"*)
    printf '%s\n' 'standalone: missing dependency (expected)' ;;
  *) printf '%s\n' "$result" >&2; exit 1 ;;
esac
