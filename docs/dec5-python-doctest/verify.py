from pathlib import Path
import subprocess
import sys

here = Path(__file__).resolve().parent
for flags, name, code in [
    ([], "spacing.txt", 1),
    (["-o", "NORMALIZE_WHITESPACE"], "spacing.txt", 0),
    (["-o", "NORMALIZE_WHITESPACE"], "wrong-value.txt", 1),
]:
    run = subprocess.run(
        [sys.executable, "-B", "-m", "doctest", *flags, str(here / name)],
        capture_output=True, encoding="utf-8",
    )
    if run.returncode != code or run.stderr or (code == 1 and "Failed example" not in run.stdout):
        raise AssertionError((run.returncode, run.stderr, run.stdout))
    print(name, " ".join(flags) or "strict", code)
