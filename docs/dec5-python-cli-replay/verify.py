import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

cli = Path(__file__).resolve().with_name("sample.py")

def replay(workdir, value):
    return subprocess.run([sys.executable, "-I", "-B", str(cli)],
                          cwd=workdir, input=value, capture_output=True,
                          encoding="utf-8", timeout=5, check=False)

with TemporaryDirectory() as tmp:
    places = [Path(tmp) / "first", Path(tmp) / "second"]
    for workdir in places:
        workdir.mkdir()
        (workdir / "labels.json").write_text('{"west":"West shelf"}', encoding="utf-8")
    first, second = [replay(p, "west\n") for p in places]
    if first.returncode or second.returncode or first.stderr or second.stderr:
        raise AssertionError("expected clean success")
    if json.loads(first.stdout) != {"label": "West shelf"} or first.stdout != second.stdout:
        raise AssertionError("normal replay diverged")
    bad = replay(places[0], "east\n")
    if (bad.returncode, bad.stdout, bad.stderr) != (2, "", "UNKNOWN_LABEL\n"):
        raise AssertionError("unexpected diagnostic")
print("same input and fixture reproduced bytes; unmatched label failed only on stderr")
