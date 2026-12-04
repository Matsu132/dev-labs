import json
from pathlib import Path
import subprocess
import sys

cli = Path(__file__).with_name("sample.py")
for args, expected in [(["--help"], "help"), (["--shelf", "north"], "usage"), (["--shelf", "west"], "json")]:
    r = subprocess.run([sys.executable, str(cli), *args], capture_output=True, text=True, timeout=5)
    if expected == "help":
        ok = r.returncode == 0 and bool(r.stdout) and not r.stderr
    elif expected == "usage":
        ok = r.returncode == 2 and not r.stdout and bool(r.stderr)
    else:
        ok = r.returncode == 0 and not r.stderr and json.loads(r.stdout) == {"shelf": "west"}
    if not ok:
        raise AssertionError((expected, r.returncode))
    print(expected, r.returncode, "stdout" if r.stdout else "stderr")
