import inspect
from trace import Trace

def label(count):
    if count == 0:
        return "empty"
    return "present"

def calls(counts):
    for count in counts:
        label(count)

file = inspect.getsourcefile(label)
lines, start = inspect.getsourcelines(label)
targets = [start + index for index, line in enumerate(lines) if line.lstrip().startswith("return ")]
if len(targets) != 2:
    raise AssertionError("unexpected synthetic function")
for values, expected in [([1], [0, 1]), ([0, 1], [1, 1])]:
    tracer = Trace(trace=False, count=True)
    tracer.runfunc(calls, values)
    counts = tracer.results().counts
    actual = [counts.get((file, line), 0) for line in targets]
    if actual != expected:
        raise AssertionError(actual)
    print(values, actual)
