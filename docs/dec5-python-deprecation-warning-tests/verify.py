import warnings

def current():
    return "ready"

def old():
    warnings.warn("use current() instead", DeprecationWarning, stacklevel=2)
    return current()

with warnings.catch_warnings(record=True) as seen:
    warnings.simplefilter("always", DeprecationWarning)
    if old() != "ready":
        raise AssertionError("old behavior changed")
    if len(seen) != 1 or seen[0].category is not DeprecationWarning:
        raise AssertionError("missing expected warning")
    if "use current()" not in str(seen[0].message):
        raise AssertionError("missing migration guidance")
    seen.clear()
    if current() != "ready" or seen:
        raise AssertionError("replacement warned or changed result")
print("old API warns with guidance; replacement returns the same value without warning")
