#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
cp -R Cargo.toml src leaf adapter "$root/"
cd "$root"
export CARGO_TARGET_DIR="$root/target" CARGO_HOME="$root/cargo-home"
CARGO_BIN=${CARGO_BIN:-cargo}
tree=$("$CARGO_BIN" tree --offline --charset ascii -e features -i fixture-leaf)
printf '%s\n' "$tree" | grep -F -A 1 'fixture-leaf feature "extra"' | grep -F 'fixture-adapter'
"$CARGO_BIN" test --offline --locked --lib
