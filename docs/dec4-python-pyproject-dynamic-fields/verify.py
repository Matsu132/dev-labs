import tomllib

CASES = [
    ('name = "fixture"\nversion = "1.0"', "static-version"),
    ('name = "fixture"\ndynamic = ["version"]', "dynamic-version"),
    ('name = "fixture"\nversion = "1.0"\ndynamic = ["version"]', "static-dynamic-conflict"),
    ('name = "fixture"\nversion = "1.0"\ndynamic = ["name"]', "name-must-be-static"),
]

def classify(project):
    dynamic = set(project.get("dynamic", []))
    if "name" in dynamic:
        return "name-must-be-static"
    if dynamic.intersection(project.keys()):
        return "static-dynamic-conflict"
    if "version" in project:
        return "static-version"
    return "dynamic-version" if "version" in dynamic else "missing-version"

for input_text, expected in CASES:
    project = tomllib.loads("[project]\n" + input_text)["project"]
    actual = classify(project)
    assert actual == expected
    print(actual)
