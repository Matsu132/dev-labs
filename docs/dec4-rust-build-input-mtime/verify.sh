#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
cp -R fixture/. "$d/"
cd "$d"
export CARGO_HOME="$d/cargo-home" CARGO_TARGET_DIR="$d/target"
run() { "${CARGO_BIN:-cargo}" run --offline --quiet; }
rewrite() {
python3 - "$1" "$2" <<'PY'
import os,sys,time
from pathlib import Path
target=Path(sys.argv[1]); target.write_text(sys.argv[2]+"\n")
future=time.time()+5
os.utime(target,(future,future))
PY
}
test "$(run)" = first:1
rewrite ignored.txt unrelated
test "$(run)" = first:1
rewrite watched.txt second
test "$(run)" = second:2
printf '%s\n' 'declared input was regenerated'
