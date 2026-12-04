import gzip
from io import BytesIO

payload = b"west,2\neast,1\n"
def archive(source_name, timestamp):
    sink = BytesIO()
    with gzip.GzipFile(filename=source_name, fileobj=sink, mode="wb", mtime=timestamp) as out:
        out.write(payload)
    data = sink.getvalue()
    if gzip.decompress(data) != payload:
        raise AssertionError("round trip changed data")
    return data

baseline = archive("", 0)
if baseline != archive("", 0) or baseline[4:8] != bytes(4) or baseline[3] & 8:
    raise AssertionError("unfixed metadata")
if baseline == archive("", 1) or baseline == archive("demo.csv", 0):
    raise AssertionError("expected header difference")
print("fixed metadata is stable; timestamp and filename each change header bytes")
