import json
import math

data = json.dumps({"ratio": 1.25}, allow_nan=False)
if json.loads(data) != {"ratio": 1.25}:
    raise AssertionError("finite value changed")
for label, number in [("nan", math.nan), ("positive infinity", math.inf), ("negative infinity", -math.inf)]:
    try:
        json.dumps({"ratio": number}, allow_nan=False)
    except ValueError:
        print(label, "rejected")
    else:
        raise AssertionError("non-finite number accepted")
