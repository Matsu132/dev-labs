import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

cli = Path(__file__).with_name("check.py")
cases = [
    ("header,memo\nwest,sample\neast,\n", 0, {"findings": []}),
    ("header,header\nwest,east\n", 1, {"findings": [{"code": "DUPLICATE_HEADER"}]}),
    ("header,header\nwest,east\nnorth\n", 1,
     {"findings": [{"code": "DUPLICATE_HEADER"}, {"code": "SHORT_ROW", "record": 2}]}),
    ('header,memo\nwest,"one\ntwo"\neast\nnorth,three,four\n', 1,
     {"findings": [{"code": "SHORT_ROW", "record": 2}, {"code": "LONG_ROW", "record": 3}]}),
    ('header,memo\nwest,"unfinished\n', 2, {"code": "INVALID_INPUT"}),
]
with TemporaryDirectory() as tmp:
    fixture = Path(tmp) / "example.csv"
    for data, code, expected in cases:
        fixture.write_bytes(data.encode("utf-8"))
        r = subprocess.run([sys.executable, str(cli), str(fixture)],
                           capture_output=True, encoding="utf-8", timeout=5)
        if r.returncode != code or r.stderr or json.loads(r.stdout) != expected:
            raise AssertionError((r.returncode, r.stdout, r.stderr))
        print(code, json.dumps(expected))
