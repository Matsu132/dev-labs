import json
from pathlib import Path
import sys

requested = sys.stdin.readline().rstrip("\r\n")
labels = json.loads(Path("labels.json").read_text(encoding="utf-8"))
if requested not in labels:
    print("UNKNOWN_LABEL", file=sys.stderr)
    raise SystemExit(2)
print(json.dumps({"label": labels[requested]}, ensure_ascii=True))
