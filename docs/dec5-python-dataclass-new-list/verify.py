from dataclasses import dataclass, field

try:
    @dataclass
    class Rejected:
        items: list[str] = []
except ValueError:
    pass
else:
    raise AssertionError("direct list default accepted")

@dataclass
class Case:
    items: list[str] = field(default_factory=list)

one, two = Case(), Case()
one.items.append("west")
if one.items != ["west"] or two.items or one.items is two.items:
    raise AssertionError("unexpected shared list")
print("direct mutable default rejected; factory gives distinct lists")
