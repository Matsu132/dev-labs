from email import policy
from email.parser import Parser
import re

def classify(saved, target):
    message = Parser(policy=policy.compat32).parsestr(saved)
    classifiers = message.get_all("Classifier", [])
    requirement = message.get("Requires-Python")
    if requirement is None:
        return "undeclared", classifiers
    match = re.fullmatch(r">=(\d+)\.(\d+)(?:,<(\d+)\.(\d+))?", requirement)
    if not match:
        return "unsupported-specifier", classifiers
    lo, hi = match.groups()[:2], match.groups()[2:]
    lower = (*map(int, lo), 0)
    upper = (*map(int, hi), 0) if hi[0] else None
    allowed = target >= lower and (upper is None or target < upper)
    return ("within" if allowed else "outside"), classifiers

header = "Name: fixture\nClassifier: Programming Language :: Python :: 3.12\n"
for constraint, expected in [(">=3.11,<3.13", "within"), (">=3.13", "outside"), (None, "undeclared")]:
    text = header + (f"Requires-Python: {constraint}\n" if constraint else "") + "\n"
    actual, labels = classify(text, (3, 12, 4))
    assert actual == expected and labels == ["Programming Language :: Python :: 3.12"]
    print(actual)
