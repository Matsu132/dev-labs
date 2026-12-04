import re
import tomllib

project = tomllib.loads("""
[project]
name = "synthetic-example"
version = "0.1"
[project.optional-dependencies]
testing = ["demo-test-tool>=1"]
[dependency-groups]
Tests_Core = ["demo-test-tool>=1"]
quality = [{include-group = "tests-core"}]
""")
def normalize(name):
    return re.sub(r"[-_.]+", "-", name).lower()

groups = {}
for name, values in project["dependency-groups"].items():
    normal = normalize(name)
    if normal in groups:
        raise ValueError("duplicate normalized development group")
    groups[normal] = values

include = normalize(groups["quality"][0]["include-group"])
assert include == "tests-core"
assert groups[include] == ["demo-test-tool>=1"]
extras = project["project"]["optional-dependencies"]
assert extras["testing"] == groups[include]
assert set(extras) == {"testing"} and not (extras.keys() & groups.keys())
print("4 synthetic group and extra assertions passed")
