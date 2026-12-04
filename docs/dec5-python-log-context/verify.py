import io
import logging

buffer = io.StringIO()
handler = logging.StreamHandler(buffer)
handler.setFormatter(logging.Formatter("%(task)s: %(message)s"))
logger = logging.Logger("sample", logging.INFO)
logger.propagate = False
logger.addHandler(handler)
for task in ["draft", "review"]:
    logging.LoggerAdapter(logger, {"task": task}).info("ready")
expected = ["draft: ready", "review: ready"]
if buffer.getvalue().splitlines() != expected:
    raise AssertionError(buffer.getvalue())
print(buffer.getvalue(), end="")
