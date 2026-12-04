#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
"${RUSTC:-rustc}" --test suite.rs -o "$d/inventory"
"$d/inventory" --list > "$d/all"
"$d/inventory" --ignored --list > "$d/ignored"
grep -Fx 'catalog_shape: test' "$d/all"
grep -Fx 'catalog_optional: test' "$d/all"
grep -Fx 'catalog_optional: test' "$d/ignored"
if grep -F catalog_shape "$d/ignored"; then exit 1; fi
