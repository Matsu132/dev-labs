from functools import lru_cache

settings = {"prefix": "v1"}

@lru_cache(maxsize=4)
def label(name):
    return settings["prefix"] + ":" + name

if label("memo") != "v1:memo":
    raise AssertionError("unexpected initial value")
settings["prefix"] = "v2"
if label("memo") != "v1:memo" or label.cache_info().hits != 1:
    raise AssertionError("expected a stale cached result")
label.cache_clear()
if label("memo") != "v2:memo" or label.cache_info().misses != 1:
    raise AssertionError("expected recomputation")
print("cache hit returned old value; invalidation recomputed new value")
