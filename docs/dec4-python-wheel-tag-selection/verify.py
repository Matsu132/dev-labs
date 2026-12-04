from itertools import product

TARGET = {
    ("py3", "none", "any"),
    ("cp312", "cp312", "manylinux_2_28_x86_64"),
}

def decision(filename):
    assert filename.endswith(".whl")
    _, py, abi, platform = filename[:-4].rsplit("-", 3)
    equivalent = set(product(py.split("."), abi.split("."), platform.split(".")))
    matching = equivalent.intersection(TARGET)
    if ("py3", "none", "any") in matching:
        return "portable"
    return "native" if matching else "no-compatible-tag"

for name, outcome in [
    ("fixture-1-py2.py3-none-any.whl", "portable"),
    ("fixture-1-cp312-cp312-manylinux_2_28_x86_64.whl", "native"),
    ("fixture-1-cp312-cp313-win_amd64.whl", "no-compatible-tag"),
]:
    assert decision(name) == outcome
    print(outcome)
