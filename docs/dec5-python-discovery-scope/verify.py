from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys

source = """
import unittest

class Demo(unittest.TestCase):
    def test_count(self):
        self.assertEqual(1 + 1, 2)
"""
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    for name in ["test_unit.py", "integration_sample.py"]:
        (root / name).write_text(source, encoding="utf-8")
    for pattern, expected in [(None, 1), ("integration_*.py", 1), ("absent_*.py", 0)]:
        args = [sys.executable, "-B", "-m", "unittest", "discover", "-s", tmp, "-v"]
        if pattern:
            args.extend(["-p", pattern])
        r = subprocess.run(args, capture_output=True, encoding="utf-8")
        marker = "integration_sample" if pattern == "integration_*.py" else "test_unit"
        if r.returncode != (0 if expected else 5) or f"Ran {expected} test" not in r.stderr:
            raise AssertionError(r.stderr)
        if expected and marker not in r.stderr:
            raise AssertionError(r.stderr)
        print(pattern or "default", expected, r.returncode)
