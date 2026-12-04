from pathlib import Path
import subprocess
import sys

sample = Path(__file__).with_name("cases.py")
for mode, expected in [("first", 1), ("grouped", 1), ("fixed", 0)]:
    run = subprocess.run(
        [sys.executable, "-B", str(sample), mode],
        capture_output=True, encoding="utf-8",
    )
    if run.returncode != expected:
        raise AssertionError(run.stderr)
    if mode == "first" and not (" : west" in run.stderr or ": west" in run.stderr):
        raise AssertionError(run.stderr)
    if mode == "first" and "east" in run.stderr:
        raise AssertionError(run.stderr)
    if mode == "grouped" and not all("aisle='" + aisle + "'" in run.stderr for aisle in ["west", "east"]):
        raise AssertionError(run.stderr)
    print(mode, run.returncode)
