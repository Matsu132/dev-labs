#!/usr/bin/env bash
# Two local mocks. Do not enable errexit: the non-zero statuses are intentionally observed.
set -uo pipefail

producer() { printf '%s\n' '{"synthetic":true}'; return "$1"; }
checker() { local line; IFS= read -r line || return 9; return "$1"; }

run_case() {
  local expected_combined="$3"
  local -a observed
  producer "$1" | checker "$2"
  # One assignment snapshots $? AND PIPESTATUS before another command resets them.
  observed=("$?" "${PIPESTATUS[@]}")
  if [[ "${observed[0]}" != "$expected_combined" || "${observed[1]}" != "$1" || "${observed[2]}" != "$2" ]]; then
    printf 'unexpected synthetic status tuple\n' >&2
    return 1
  fi
  printf 'producer=%s checker=%s combined=%s\n' "${observed[1]}" "${observed[2]}" "${observed[0]}"
}
run_case 5 0 5 || exit 1
run_case 0 1 1 || exit 1
run_case 5 1 1 || exit 1
