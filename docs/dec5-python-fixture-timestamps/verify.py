from datetime import datetime, timezone

def parse_instant(text):
    value = datetime.fromisoformat(text)
    if value.utcoffset() is None:
        raise ValueError("offset required")
    return value.astimezone(timezone.utc)

one = parse_instant("2026-04-18T03:30:00Z")
two = parse_instant("2026-04-18T12:30:00+09:00")
if one != two or one.isoformat() != "2026-04-18T03:30:00+00:00":
    raise AssertionError("equal instants did not normalize equally")
try:
    parse_instant("2026-04-18T12:30:00")
except ValueError as error:
    if str(error) != "offset required":
        raise
else:
    raise AssertionError("missing offset accepted")
print("equivalent offsets match; missing offset rejected")
