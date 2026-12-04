import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    report = root / "report.json"
    draft = root / "draft.json"
    report.write_text('{"count":1}', encoding="utf-8")
    for sample, expected in [('{"count":"two"}', 1), ('{"count":2}', 2)]:
        draft.write_text(sample, encoding="utf-8")
        candidate = json.loads(draft.read_text(encoding="utf-8"))
        if type(candidate["count"]) is int:
            os.replace(draft, report)
        else:
            draft.unlink()
        saved = json.loads(report.read_text(encoding="utf-8"))
        if saved != {"count": expected} or draft.exists():
            raise AssertionError(saved)
        print(saved)
