from contextlib import ExitStack, contextmanager

def simulate(fail):
    events = []
    @contextmanager
    def item(name):
        if name == fail:
            events.append("failed:" + name)
            raise ValueError(name)
        events.append("open:" + name)
        try:
            yield name
        finally:
            events.append("close:" + name)
    try:
        with ExitStack() as stack:
            for name in ["a", "b", "c"]:
                stack.enter_context(item(name))
    except ValueError as error:
        events.append("reported:" + str(error))
    return events

cases = [
    (None, ["open:a", "open:b", "open:c", "close:c", "close:b", "close:a"]),
    ("c", ["open:a", "open:b", "failed:c", "close:b", "close:a", "reported:c"]),
]
for fail, expected in cases:
    got = simulate(fail)
    if got != expected:
        raise AssertionError((expected, got))
    print(" ".join(got))
