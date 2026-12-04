import tomllib

LOCK = """
lock-version = "1.0"
environments = ["sys_platform == 'linux'"]

[[packages]]
name = "fixture-addon"
marker = "platform_machine == 'x86_64'"
"""
lock = tomllib.loads(LOCK)
predicates = {
    "sys_platform == 'linux'": ("sys_platform", "linux"),
    "platform_machine == 'x86_64'": ("platform_machine", "x86_64"),
}

def satisfied(marker, saved):
    field, expected = predicates[marker]
    return saved[field] == expected

cases = [
    ({"sys_platform": "linux", "platform_machine": "x86_64"}, (True, True, "selected")),
    ({"sys_platform": "win32", "platform_machine": "x86_64"}, (False, None, "out-of-scope")),
    ({"sys_platform": "linux", "platform_machine": "aarch64"}, (True, False, "not-selected")),
]
results = []
for saved, expected in cases:
    covered = any(satisfied(marker, saved) for marker in lock["environments"])
    match = satisfied(lock["packages"][0]["marker"], saved) if covered else None
    status = "out-of-scope" if not covered else ("selected" if match else "not-selected")
    assert (covered, match, status) == expected
    results.append((covered, match, status))
for row in results:
    print(*row)
