import json
from pathlib import Path
import random

def fixture(rng):
    return [rng.randrange(10) for _ in range(4)]

expected = json.loads(Path(__file__).with_name("expected.json").read_text(encoding="utf-8"))
seed = 220
first = fixture(random.Random(seed))
unrelated = random.Random(17)
fixture(unrelated)
second = fixture(random.Random(seed))
if first != expected or second != expected:
    raise AssertionError((first, second, expected))

shared = random.Random(seed)
shared.randrange(10)
if fixture(shared) == expected:
    raise AssertionError("synthetic comparison did not detect state consumption")
print("independent generators match the saved fixture; shared state changes the sequence")
