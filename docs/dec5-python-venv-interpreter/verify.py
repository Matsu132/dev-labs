import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

with TemporaryDirectory() as tmp:
    env = Path(tmp).resolve() / "example"
    subprocess.run([sys.executable, "-m", "venv", "--without-pip", str(env)], check=True)
    interpreter = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    raw = subprocess.check_output(
        [str(interpreter), "-I", "-B", "-c",
         "import json,sys; print(json.dumps([sys.prefix, sys.base_prefix]))"],
        encoding="utf-8",
    )
    prefix, base = map(Path, json.loads(raw))
    if prefix.resolve() != env or prefix.resolve() == base.resolve():
        raise AssertionError("expected the selected virtual environment")
print("direct interpreter selected the expected virtual environment")
