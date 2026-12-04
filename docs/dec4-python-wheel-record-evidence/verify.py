import base64
import csv
import hashlib
import io

RECORD = "fixture-1.dist-info/RECORD"

def sha256(data):
    return "sha256=" + base64.urlsafe_b64encode(hashlib.sha256(data).digest()).decode().rstrip("=")

files = {"fixture/good.py": b"good", "fixture/bad.py": b"actual",
         "fixture/missing.py": b"omitted", "fixture/nohash.py": b"field missing"}
manifest = (
    f"fixture/good.py,{sha256(b'good')},4\n"
    f"fixture/bad.py,{sha256(b'other!')},6\n"
    f"fixture/nohash.py,,13\n{RECORD},,\n"
)
rows = {}
for path, checksum, size in csv.reader(io.StringIO(manifest)):
    assert path not in rows
    rows[path] = (checksum, size)

def status(path):
    if path not in rows:
        return "no-row"
    checksum, size = rows[path]
    if path == RECORD:
        return "self-without-hash" if not checksum and not size else "invalid-self-row"
    if not checksum or not size:
        return "missing-field"
    data = files[path]
    return "match" if (checksum, size) == (sha256(data), str(len(data))) else "mismatch"

expected = ["match", "mismatch", "no-row", "missing-field", "self-without-hash"]
actual = [status(path) for path in [*files, RECORD]]
assert actual == expected
print(*actual)
