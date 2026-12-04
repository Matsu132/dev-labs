from email import policy
from email.parser import BytesParser

raw = (
    b"Metadata-Version: 2.4\nName: fixture-demo\nVersion: 1\n"
    b"Requires-Dist: fixture-alpha[cli]>=1\n"
    b"Requires-Dist: fixture-beta; python_version < '3.15'\n\n"
)

def requires_dist(saved):
    message = BytesParser(policy=policy.compat32).parsebytes(saved)
    return message.get_all("Requires-Dist", [])

lines = requires_dist(raw)
assert lines == ["fixture-alpha[cli]>=1", "fixture-beta; python_version < '3.15'"]
assert requires_dist(b"Metadata-Version: 2.4\nName: no-deps\nVersion: 1\n\n") == []
print("all dependency declaration lines and qualifiers retained")
