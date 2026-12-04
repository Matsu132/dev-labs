import json
import re

def compare(before, after):
    if any(report.get("version") != "1" for report in (before, after)):
        return {"status": "unsupported-version"}
    def inventory(report):
        out = {}
        for item in report["installed"]:
            meta = item["metadata"]
            key = re.sub(r"[-_.]+", "-", meta["name"]).lower()
            if key in out:
                raise ValueError("ambiguous inventory entry")
            out[key] = meta["version"]
        return out
    a, b = map(inventory, (before, after))
    changed = {key: [a.get(key), b.get(key)] for key in sorted(a.keys() | b.keys())
               if a.get(key) != b.get(key)}
    return {"status": "compared", "inventory_changes": changed,
            "environment_changed": before["environment"] != after["environment"],
            "dependency_compatibility": "not-checked"}

def snapshot(name="Fixture_Test", version="1.0", python="3.12", schema="1"):
    return {"version":schema, "pip_version":"26.2", "installed":[
        {"metadata":{"name":name,"version":version}}],
        "environment":{"python_version":python}}

assert compare(snapshot(), snapshot("fixture-test"))["inventory_changes"] == {}
assert compare(snapshot(), snapshot(version="2.0")) == {
    "status":"compared", "inventory_changes":{"fixture-test":["1.0","2.0"]},
    "environment_changed":False, "dependency_compatibility":"not-checked"}
assert compare(snapshot(), snapshot(python="3.13"))["environment_changed"]
assert compare(snapshot(), snapshot(schema="future")) == {"status":"unsupported-version"}
print("4 synthetic inventory assertions passed")
