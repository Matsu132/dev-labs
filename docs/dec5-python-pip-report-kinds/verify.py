entries = [{"metadata": {"name": "paper-notes", "version": "1.0"}, "requested": True}]
planned = {"kind": "installation-report", "mode": "dry-run",
           "report": {"version": "1", "install": entries}}
completed = {"kind": "installation-report", "mode": "completed",
             "report": {"version": "1", "install": entries}}
inventory = {"kind": "inspect", "report": {"version": "1", "installed": []}}

def classify(evidence):
    report = evidence["report"]
    if report.get("version") != "1":
        return "UNSUPPORTED_REPORT", None
    if evidence["kind"] == "installation-report" and isinstance(report.get("install"), list):
        return {"dry-run": "PLANNED_INSTALL", "completed": "RECORDED_INSTALL_OPERATION"}[
            evidence["mode"]], len(report["install"])
    if evidence["kind"] == "inspect" and isinstance(report.get("installed"), list):
        return "INVENTORY_SNAPSHOT", len(report["installed"])
    return "UNSUPPORTED_REPORT", None

for evidence, expected in [
    (planned, ("PLANNED_INSTALL", 1)),
    (completed, ("RECORDED_INSTALL_OPERATION", 1)),
    (inventory, ("INVENTORY_SNAPSHOT", 0)),
]:
    actual = classify(evidence)
    if actual != expected:
        raise AssertionError(actual)
    print(*actual)
