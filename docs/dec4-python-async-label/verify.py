import asyncio
from contextvars import ContextVar

label = ContextVar("fixture_label", default="parent")

async def verify():
    all_ready = asyncio.Event()
    waiting = []

    async def worker(value):
        token = label.set(value)
        try:
            first = label.get()
            waiting.append(value)
            if len(waiting) == 2:
                all_ready.set()
            await all_ready.wait()
            observed = (first, label.get())
        finally:
            label.reset(token)
        return observed + (label.get(),)

    assert await asyncio.gather(worker("alpha"), worker("beta")) == [
        ("alpha", "alpha", "parent"), ("beta", "beta", "parent")
    ]
    assert label.get() == "parent"

asyncio.run(verify())
print("task context was distinct across the same synchronization point")
