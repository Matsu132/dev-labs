from enum import Enum, unique

class Aliased(Enum):
    CLEAN = "clean"
    REVIEW = "review"
    SECOND_REVIEW = "review"

if [value.name for value in Aliased] != ["CLEAN", "REVIEW"]:
    raise AssertionError("ordinary iteration should omit aliases")
if Aliased.__members__["SECOND_REVIEW"] is not Aliased.REVIEW:
    raise AssertionError("missing alias")
try:
    unique(Aliased)
except ValueError:
    pass
else:
    raise AssertionError("duplicate was accepted by unique")

@unique
class Outcomes(Enum):
    CLEAN = "clean"
    REVIEW = "review"

if len(list(Outcomes)) != 2:
    raise AssertionError("unique outcomes changed")
print("ordinary Enum aliases a duplicate; unique rejects it")
