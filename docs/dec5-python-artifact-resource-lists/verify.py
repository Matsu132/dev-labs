import json
from pathlib import Path

fixture = json.loads(Path(__file__).with_name("inventory.json").read_text(encoding="utf-8"))
left, right = set(fixture["sdist"]), set(fixture["wheel"])
code = {(True, True): "BOTH", (True, False): "SDIST_ONLY",
        (False, True): "WHEEL_ONLY", (False, False): "NEITHER"}
report = [code[(resource in left, resource in right)] for resource in fixture["required"]]
if report != ["BOTH", "SDIST_ONLY", "WHEEL_ONLY", "NEITHER"]:
    raise AssertionError(report)
print(report)
