from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

probe = """
import sys
sys.path[:] = [sys.argv[1]]
try:
    import paper_demo
except ModuleNotFoundError:
    print("NOT_VISIBLE")
else:
    print(paper_demo.LABEL)
"""
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    flat, src_root = root / "flat", root / "src-layout"
    flat.mkdir()
    (src_root / "src").mkdir(parents=True)
    for folder in [flat, src_root / "src"]:
        (folder / "paper_demo.py").write_text('LABEL = "VISIBLE"\n', encoding="utf-8")
    for lookup, expected in [(flat, "VISIBLE"), (src_root, "NOT_VISIBLE"),
                             (src_root / "src", "VISIBLE")]:
        actual = subprocess.check_output(
            [sys.executable, "-I", "-B", "-c", probe, str(lookup)],
            encoding="utf-8", timeout=5,
        ).strip()
        if actual != expected:
            raise AssertionError(actual)
        print(actual)
