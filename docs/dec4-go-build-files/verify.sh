#!/bin/sh
set -eu
cd "$(dirname "$0")"
export GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off CGO_ENABLED=0 GOWORK=off
check() {
  os=$1 arch=$2 tags=$3 expected=$4
  actual=$(GOOS="$os" GOARCH="$arch" go list "-tags=$tags" -f '{{join .GoFiles ","}}|{{join .TestGoFiles ","}}' .)
  if [ "$actual" != "$expected" ]; then
    printf '%s\n' "expected $expected, got $actual" >&2
    exit 1
  fi
  printf '%s/%s %s: %s\n' "$os" "$arch" "$tags" "$actual"
}
check linux amd64 demo 'common.go,feature_linux_amd64.go|sample_amd64_test.go'
check linux amd64 '' 'common.go|sample_amd64_test.go'
check windows amd64 demo 'common.go,platform_windows.go|sample_amd64_test.go'
check linux arm64 demo 'common.go|'
