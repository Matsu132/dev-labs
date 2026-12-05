from collections import Counter
import csv
import io
import json
import os
import stat
import sys

MAX_BYTES = 64 * 1024
MAX_ROWS = 512

def read_fixture(path):
    fd = os.open(path, os.O_RDONLY | getattr(os, "O_NONBLOCK", 0))
    with os.fdopen(fd, "rb") as stream:
        if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
            raise ValueError("not a regular file")
        data = stream.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("input too large")
    return data.decode("utf-8")

def inspect(text):
    rows = csv.reader(io.StringIO(text, newline=""), strict=True)
    header = next(rows, [])
    if not header or any(column == "" for column in header):
        raise ValueError("invalid header")
    findings = []
    if any(count > 1 for count in Counter(header).values()):
        findings.append({"code": "DUPLICATE_HEADER"})
    for index, row in enumerate(rows, start=1):
        if index > MAX_ROWS:
            raise ValueError("too many records")
        if len(row) != len(header):
            findings.append({
                "code": "SHORT_ROW" if len(row) < len(header) else "LONG_ROW",
                "record": index,
            })
    return findings

def main(args):
    try:
        if len(args) != 1:
            raise ValueError("expected one file")
        findings = inspect(read_fixture(args[0]))
    except (OSError, ValueError, csv.Error):
        print(json.dumps({"code": "INVALID_INPUT"}))
        return 2
    print(json.dumps({"findings": findings}))
    return 1 if findings else 0

if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
