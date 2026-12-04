from inspect import signature

def sample(label, *, count=1):
    raise AssertionError("this example must not call the callback")

sig = signature(sample)
bound = sig.bind("west")
bound.apply_defaults()
if dict(bound.arguments) != {"label": "west", "count": 1}:
    raise AssertionError(bound.arguments)
for args in [(), ("west", 2)]:
    try:
        sig.bind(*args)
    except TypeError:
        print(args, "rejected")
    else:
        raise AssertionError("expected failure to bind")
print("valid binding and default resolved without calling")
