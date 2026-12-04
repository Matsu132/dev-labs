from email import policy
from email.parser import BytesParser
import re
import tomllib

name_pattern = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?")
project = '[project]\nname = "Paper_Notes"\n'

def normalize(value):
    if not name_pattern.fullmatch(value):
        raise ValueError("invalid distribution name")
    return re.sub(r"[-_.]+", "-", value).lower()

def check(project_text, metadata):
    name = tomllib.loads(project_text)["project"]["name"]
    message = BytesParser(policy=policy.default).parsebytes(metadata)
    fields = message.get_all("Name", [])
    if not fields:
        return "MISSING_NAME"
    if len(fields) != 1:
        return "MULTIPLE_NAMES"
    try:
        equal = normalize(name) == normalize(str(fields[0]))
    except ValueError:
        return "INVALID_NAME"
    return "MATCH" if equal else "MISMATCH"

for metadata, expected in [
    (b"Name: paper...NOTES\n", "MATCH"),
    (b"Name: paper-memos\n", "MISMATCH"),
    (b"", "MISSING_NAME"),
    (b"Name: paper-notes\nName: paper-notes\n", "MULTIPLE_NAMES"),
    (b"Name: paper notes\n", "INVALID_NAME"),
]:
    result = check(project, b"Metadata-Version: 2.1\n" + metadata + b"Version: 1.0\n\n")
    if result != expected:
        raise AssertionError((result, expected))
    print(result)
