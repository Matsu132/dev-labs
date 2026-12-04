#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
export CARGO_TARGET_DIR="$root/target" CARGO_HOME="$root/cargo-home"
CARGO_BIN=${CARGO_BIN:-cargo}
run() { "$CARGO_BIN" test --offline --locked --lib "$@"; }
default=$(run)
both=$(run --workspace)
extra=$(run -p fixture-extra)
printf '%s\n' "$default" | grep -F 'core_selected ... ok'
printf '%s\n' "$both" | grep -F 'core_selected ... ok'
printf '%s\n' "$both" | grep -F 'extra_selected ... ok'
printf '%s\n' "$extra" | grep -F 'extra_selected ... ok'
if printf '%s\n' "$default" | grep -F 'extra_selected'; then exit 1; fi
if printf '%s\n' "$extra" | grep -F 'core_selected'; then exit 1; fi
