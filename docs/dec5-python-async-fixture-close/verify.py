import asyncio
from contextlib import aclosing

async def labels(events):
    try:
        events.append("started")
        yield "west"
        events.append("continued")
        yield "east"
    finally:
        events.append("closed")

async def main():
    events = []
    async with aclosing(labels(events)) as stream:
        async for item in stream:
            if item != "west":
                raise AssertionError(item)
            events.append("received")
            break
        if events != ["started", "received"]:
            raise AssertionError(events)
    if events != ["started", "received", "closed"]:
        raise AssertionError(events)
    print(*events)

asyncio.run(main())
