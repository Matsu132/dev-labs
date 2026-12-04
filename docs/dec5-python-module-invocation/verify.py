from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

with TemporaryDirectory() as tmp:
    sample = Path(tmp) / "demo_example"
    sample.mkdir()
    (sample / "__init__.py").write_text("", encoding="utf-8")
    (sample / "labels.py").write_text('LABEL = "west"\n', encoding="utf-8")
    main = sample / "entry.py"
    main.write_text("from .labels import LABEL\nprint(LABEL)\n", encoding="utf-8")
    for args, status in [(["-m", "demo_example.entry"], 0), ([str(main)], 1)]:
        r = subprocess.run([sys.executable, "-E", "-B", *args], cwd=tmp,
                           capture_output=True, encoding="utf-8")
        if r.returncode != status:
            raise AssertionError(r.stderr)
        if status and "no known parent package" not in r.stderr:
            raise AssertionError(r.stderr)
        if status == 0 and r.stdout != "west\n":
            raise AssertionError(r.stdout)
        print(args[0] if status == 0 else "direct file", status)
