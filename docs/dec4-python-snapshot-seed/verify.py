import os
from pathlib import Path
import subprocess
import sys

if sys.argv[1:] == ["emit"]:
    import json
    saved = {"labels": sorted({"gamma", "alpha", "beta"}), "observed": ["second", "first"]}
    print(json.dumps(saved, sort_keys=True, separators=(",", ":")), end="")
else:
    fixture = str(Path(__file__).resolve())
    def snapshot(seed):
        env = dict(os.environ, PYTHONHASHSEED=str(seed))
        return subprocess.check_output([sys.executable, "-S", fixture, "emit"], env=env)

    expected = b'{"labels":["alpha","beta","gamma"],"observed":["second","first"]}'
    assert snapshot(1) == snapshot(20) == expected
    print("unordered labels normalized; ordered observations unchanged")
