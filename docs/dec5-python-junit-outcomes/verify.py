from collections import Counter
from pathlib import Path
from xml.etree import ElementTree

def observe(saved):
    if saved is None:
        return "NO_REPORT", {}
    suite = ElementTree.fromstring(saved)
    outcomes = []
    for case in suite.findall("testcase"):
        markers = [tag for tag in ["skipped", "failure", "error"] if case.find(tag) is not None]
        if len(markers) > 1:
            raise ValueError("ambiguous outcome")
        outcomes.append(markers[0] if markers else "pass")
    counts = Counter(outcomes)
    if len(outcomes) != int(suite.get("tests")) or any(
        counts[key] != int(suite.get(attr))
        for key, attr in [("skipped", "skipped"), ("failure", "failures"), ("error", "errors")]
    ):
        raise ValueError("summary disagrees with cases")
    return outcomes, counts

saved = Path(__file__).with_name("report.xml").read_bytes()
if observe(saved) != (["pass", "skipped", "failure", "error"],
                      {"pass": 1, "skipped": 1, "failure": 1, "error": 1}):
    raise AssertionError("outcome mismatch")
if observe(None) != ("NO_REPORT", {}):
    raise AssertionError("missing report accepted")
print("pass=1 skipped=1 failure=1 error=1; absent report is not a success")
