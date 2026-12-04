#!/bin/sh
set -eu
original=$(cd "$(dirname "$0")" && pwd -P)
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cp -R "$original/fixture/." "$d/"
cd "$d"
export CARGO_HOME="$d/cargo-home"
"${CARGO_BIN:-cargo}" package --list --offline > listing
grep -Fx README.md listing
grep -Fx src/lib.rs listing
grep -Fx Cargo.toml.orig listing
if grep -Fx local-note.txt listing; then exit 1; fi
