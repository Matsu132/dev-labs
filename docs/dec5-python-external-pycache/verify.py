from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    src = root / "src"
    src.mkdir()
    (src / "sample_cache_module.py").write_text("VALUE = 1\n", encoding="utf-8")
    prefix = root / "bytecode"
    probe = "import sample_cache_module as m; print(m.__cached__)"
    r = subprocess.run(
        [sys.executable, "-E", "-X", "pycache_prefix=" + str(prefix), "-c", probe],
        cwd=src, check=True, capture_output=True, encoding="utf-8",
    )
    bytecode = Path(r.stdout.strip())
    if not bytecode.is_relative_to(prefix) or not bytecode.is_file() or (src / "__pycache__").exists():
        raise AssertionError("cache not isolated")
print("bytecode was created outside the source tree")
