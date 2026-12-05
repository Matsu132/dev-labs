import csv
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as tmp:
    file = Path(tmp) / "sample.csv"
    file.write_bytes(b'name,note\r\nwest,"line 1\r\nline 2"\r\n')
    for setting, ending in [("", "\r\n"), (None, "\n")]:
        with file.open(encoding="utf-8", newline=setting) as stream:
            rows = list(csv.reader(stream))
        expected = [["name", "note"], ["west", "line 1" + ending + "line 2"]]
        if rows != expected:
            raise AssertionError(rows)
        print("newline =", repr(setting), "records =", len(rows) - 1, "note =", repr(rows[1][1]))
