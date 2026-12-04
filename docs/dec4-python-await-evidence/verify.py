import asyncio
import gc
import warnings

effects = []

async def fixture():
    effects.append("processed")
    return "result"

with warnings.catch_warnings(record=True) as seen:
    warnings.simplefilter("always", RuntimeWarning)
    pending = fixture()
    assert effects == []
    del pending
    gc.collect()
    assert any(row.category is RuntimeWarning and "was never awaited" in str(row.message)
               for row in seen)
assert effects == []

async def execute():
    return await fixture()

assert asyncio.run(execute()) == "result"
assert effects == ["processed"]
print("observed warnings and actual coroutine execution separately")
