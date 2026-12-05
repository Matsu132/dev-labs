#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
cp Cargo.toml "$root/"
mkdir "$root/src"
cp src/lib.rs "$root/src/"
cd "$root"
export CARGO_TARGET_DIR="$root/target" CARGO_HOME="$root/cargo-home"
CARGO_BIN=${CARGO_BIN:-cargo}
locked_failure() {
  if "$CARGO_BIN" check --offline --locked > outcome 2>&1; then exit 1; fi
  grep -E 'lock file.*needs to be updated|lock file.*was not present|cannot (create|update) the lock file.*because --locked was passed' outcome
}
locked_failure
test ! -e Cargo.lock
"$CARGO_BIN" generate-lockfile --offline
"$CARGO_BIN" check --offline --locked
sed 's/0\.1\.0/0.2.0/' Cargo.toml > next.toml
mv next.toml Cargo.toml
locked_failure
grep -Fx 'version = "0.1.0"' Cargo.lock
"$CARGO_BIN" generate-lockfile --offline
"$CARGO_BIN" check --offline --locked
grep -Fx 'version = "0.2.0"' Cargo.lock
