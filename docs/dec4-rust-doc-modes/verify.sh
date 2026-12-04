#!/bin/sh
set -eu
cd "$(dirname "$0")"
report=$(rustdoc --test --edition=2021 --crate-name doc_modes lib.rs)
printf '%s\n' "$report"
printf '%s\n' "$report" | grep -q '3 passed; 0 failed; 1 ignored'
