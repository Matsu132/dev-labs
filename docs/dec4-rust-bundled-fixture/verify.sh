#!/bin/sh
set -eu
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
d=$(cd "$d" && pwd -P)
"${RUSTC:-rustc}" --test fixture.rs -o "$d/harness"
mkdir "$d/one" "$d/two"
printf '{"tools":["other"]}\n' > "$d/two/fixture.json"
(cd "$d/one" && "$d/harness")
(cd "$d/two" && "$d/harness")
