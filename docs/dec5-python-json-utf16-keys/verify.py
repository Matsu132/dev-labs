import json
from pathlib import Path
import subprocess

values = {"\ue000": ["west"], "\U00010000": ["east", "west"]}
python_order = sorted(values)
utf16_order = sorted(values, key=lambda key: key.encode("utf-16-be"))
if python_order != ["\ue000", "\U00010000"] or utf16_order != ["\U00010000", "\ue000"]:
    raise AssertionError("expected different code point and UTF-16 order")
expected = json.dumps({key: values[key] for key in utf16_order},
                      ensure_ascii=False, separators=(",", ":")).encode("utf-8")
script = Path(__file__).resolve().with_name("emit.mts")
result = subprocess.run(["node", str(script)], capture_output=True, check=True, timeout=5)
if result.stderr or result.stdout != expected:
    raise AssertionError("saved UTF-8 bytes diverged")
if json.loads(result.stdout)["\U00010000"] != ["east", "west"]:
    raise AssertionError("array order changed")
print("opposite default key orders; identical UTF-8 output using UTF-16 sort")
