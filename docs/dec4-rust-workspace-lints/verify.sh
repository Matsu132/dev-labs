#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
export CARGO_HOME="$d/cargo-home" CARGO_TARGET_DIR="$d/target"
CARGO_BIN=${CARGO_BIN:-cargo}
"$CARGO_BIN" check --offline --locked -p fixture-standalone > "$d/standalone" 2>&1
grep -F 'warning: unused import' "$d/standalone"
if "$CARGO_BIN" check --offline --locked -p fixture-inherits > "$d/inherits" 2>&1; then exit 1; fi
grep -F 'error: unused import' "$d/inherits"
