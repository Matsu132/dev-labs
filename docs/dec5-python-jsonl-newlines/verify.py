import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

fixture = [{"note": "line 1\nline 2"}, {"note": "棚"}]
rows = [json.dumps(row, ensure_ascii=False) for row in fixture]
reader = Path(__file__).with_name("read.mts")
with TemporaryDirectory() as tmp:
    f = Path(tmp) / "sample.jsonl"
    for saved, expected in [
        ("\n".join(rows) + "\n", 0),
        ("\n".join(rows), 0),
        ("\n\n".join(rows) + "\n", 2),
    ]:
        f.write_bytes(saved.encode("utf-8"))
        r = subprocess.run(["node", str(reader), str(f)], capture_output=True,
                           encoding="utf-8", timeout=5)
        if r.returncode != expected:
            raise AssertionError(r.returncode)
        if not expected and (r.stderr or json.loads(r.stdout) != fixture):
            raise AssertionError("record count or content changed")
        if expected and (r.stdout or r.stderr != "INVALID_RECORD\n"):
            raise AssertionError("expected an invalid record only")
        print(expected)
