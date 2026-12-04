from packaging.specifiers import SpecifierSet
from packaging.version import Version

versions = ["1.1rc1", "1.0", "1.1.dev1", "1.1"]
ordered = [str(item) for item in sorted(map(Version, versions))]
if ordered != ["1.0", "1.1.dev1", "1.1rc1", "1.1"]:
    raise AssertionError(ordered)

rule = SpecifierSet(">=1.0,<2")
candidates = ["1.0", "1.1rc1", "1.1"]
normal = list(rule.filter(candidates))
include_prereleases = list(rule.filter(candidates, prereleases=True))
if normal != ["1.0", "1.1"] or include_prereleases != candidates:
    raise AssertionError((normal, include_prereleases))
print(ordered, normal, include_prereleases)
