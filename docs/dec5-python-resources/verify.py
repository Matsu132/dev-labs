from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

here = Path(__file__).resolve().parent
probe = """
import sys
from importlib.resources import as_file, files

sys.path.insert(0, sys.argv[1])
resource = files("sample_memo").joinpath("memo.txt")
text = resource.read_text(encoding="utf-8")
with as_file(resource) as path:
    if path.read_text(encoding="utf-8") != text:
        raise AssertionError("read methods differ")
print(text, end="")
"""
with TemporaryDirectory() as tmp:
    archive = Path(tmp) / "sample.zip"
    with ZipFile(archive, "w") as package:
        for name in ["__init__.py", "memo.txt"]:
            path = here / "sample_memo" / name
            package.write(path, "sample_memo/" + name)
    for source in [here, archive]:
        run = subprocess.run(
            [sys.executable, "-I", "-B", "-c", probe, str(source)],
            check=True, capture_output=True, encoding="utf-8",
        )
        if run.stdout != "図書館で集合\n":
            raise AssertionError("unexpected memo")
print("directory and ZIP both returned the same UTF-8 memo")
