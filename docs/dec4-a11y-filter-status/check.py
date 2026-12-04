from html.parser import HTMLParser
from pathlib import Path

class Elements(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
    def handle_starttag(self, tag, attrs):
        self.rows.append((tag, dict(attrs)))

def expected_markers(text):
    parser = Elements()
    parser.feed(text)
    rows = parser.rows
    ids = [a.get("id") for t, a in rows if t == "input"]
    statuses = [a for t, a in rows if a.get("role") == "status"]
    return ids == ["tool-filter"] and len(statuses) == 1 and "No tools found" in text and ".focus(" not in text

root = Path(__file__).parent
assert expected_markers((root / "example.html").read_text(encoding="utf-8"))
assert not expected_markers((root / "comparison.html").read_text(encoding="utf-8"))
