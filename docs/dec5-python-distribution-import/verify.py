from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys

probe = """
from importlib import metadata
import sys
sys.path[:] = [sys.argv[1]]
if metadata.version("dec5-demo-dist") != "1.2.3":
    raise AssertionError("incorrect version")
if metadata.packages_distributions().get("dec5_demo_import") != ["dec5-demo-dist"]:
    raise AssertionError("incorrect import mapping")
try:
    metadata.version("dec5_demo_import")
except metadata.PackageNotFoundError:
    pass
else:
    raise AssertionError("accepted an import name as a distribution")
"""
with TemporaryDirectory() as tmp:
    info = Path(tmp) / "dec5_demo_dist-1.2.3.dist-info"
    info.mkdir()
    (info / "METADATA").write_text(
        "Metadata-Version: 2.1\nName: dec5-demo-dist\nVersion: 1.2.3\n", encoding="utf-8",
    )
    (info / "top_level.txt").write_text("dec5_demo_import\n", encoding="utf-8")
    subprocess.run([sys.executable, "-I", "-B", "-c", probe, tmp], check=True)
print("distribution version and import mapping are separate")
