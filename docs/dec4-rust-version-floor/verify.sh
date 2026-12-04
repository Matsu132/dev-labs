#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cp -R Cargo.toml src "$d/"
cd "$d"
RUSTC=${RUSTC:-rustc}
export RUSTC CARGO_HOME="$d/cargo-home" CARGO_TARGET_DIR="$d/target"
test "$("$RUSTC" --version | awk '{print $2}')" = 1.91.1
CARGO_BIN=${CARGO_BIN:-cargo}
"$CARGO_BIN" check --offline
sed 's/rust-version = "1\.91"/rust-version = "1.92"/' Cargo.toml > next.toml
mv next.toml Cargo.toml
if "$CARGO_BIN" check --offline > result 2>&1; then exit 1; fi
grep -F 'requires rustc 1.92' result
