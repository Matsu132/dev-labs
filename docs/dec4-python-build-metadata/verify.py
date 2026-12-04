import tomllib

BASE = """
[build-system]
requires = ["fixture-helper==1"]
build-backend = "fixture_backend.api"
[project]
name = "fixture-demo"
version = "1.0"
dependencies = ["fixture-runtime>=2"]
"""
def inspect(declaration):
    config = tomllib.loads(declaration)
    return config["build-system"]["requires"], config["project"]["dependencies"]

build, runtime = inspect(BASE)
assert build == ["fixture-helper==1"] and runtime == ["fixture-runtime>=2"]
build, runtime = inspect(BASE.replace('requires = ["fixture-helper==1"]', 'requires = []'))
assert "fixture-helper==1" not in build and runtime == ["fixture-runtime>=2"]
print("build requirement and runtime dependencies remained distinct")
