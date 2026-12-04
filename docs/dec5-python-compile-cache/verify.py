from pathlib import Path
from tempfile import TemporaryDirectory
import importlib.util
import struct
import subprocess
import sys

def build(source, mode):
    subprocess.run([sys.executable, "-m", "compileall", "-fq",
                    "--invalidation-mode", mode, str(source)], check=True)
    data = Path(importlib.util.cache_from_source(source)).read_bytes()
    if data[:4] != importlib.util.MAGIC_NUMBER:
        raise AssertionError("wrong cache version")
    return struct.unpack_from("<I", data, 4)[0], data[8:16]

with TemporaryDirectory() as temp:
    source = Path(temp) / "sample.py"
    source.write_text("count = 2\n", encoding="utf-8")
    timestamp, _ = build(source, "timestamp")
    checked, before = build(source, "checked-hash")
    source.write_text("count = 3\n", encoding="utf-8")
    changed, after = build(source, "checked-hash")
    if (timestamp, checked, changed) != (0, 3, 3) or before == after:
        raise AssertionError("incorrect flags or unchanged hash")
print("timestamp=0; checked-hash=3; changed source changed its hash")
