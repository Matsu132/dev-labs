from typing import NotRequired, Required, TypedDict

class Fixture(TypedDict):
    name: Required[str]
    enabled: NotRequired[bool]

def validate(value):
    if "name" not in value:
        return "missing-name"
    if not isinstance(value["name"], str):
        return "invalid-name"
    if "enabled" in value and type(value["enabled"]) is not bool:
        return "invalid-enabled"
    return "accepted"

assert Fixture.__required_keys__ == {"name"}
assert Fixture.__optional_keys__ == {"enabled"}
assert validate(Fixture(name="synthetic")) == "accepted"
assert validate(Fixture()) == "missing-name"
assert validate(Fixture(name="synthetic", enabled=None)) == "invalid-enabled"
print("runtime validation is separate from TypedDict construction")
