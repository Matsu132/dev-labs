from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

sample = Path(__file__).resolve().parent / "sample"
with TemporaryDirectory() as root:
    root = Path(root)
    archive = root / "sample.pyz"
    subprocess.run(
        [sys.executable, "-B", "-m", "zipapp", str(sample), "-o", str(archive)],
        check=True,
    )
    run = subprocess.run(
        [sys.executable, "-I", "-B", str(archive), "west"],
        check=True, capture_output=True, encoding="utf-8",
    )
    if run.stdout != "aisle=west\n":
        raise AssertionError(run.stdout)
    empty = root / "empty"
    empty.mkdir()
    absent = root / "empty.pyz"
    bad = subprocess.run(
        [sys.executable, "-B", "-m", "zipapp", str(empty), "-o", str(absent)],
        capture_output=True, encoding="utf-8",
    )
    if bad.returncode != 1 or "entry point" not in bad.stderr or absent.exists():
        raise AssertionError((bad.returncode, bad.stderr))
print("launchable archive passed; absent entry point correctly failed")
