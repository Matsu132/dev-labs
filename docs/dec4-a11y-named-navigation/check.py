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
    names = [a.get("aria-labelledby") for t, a in rows if t == "nav"]
    headings = [a.get("id") for t, a in rows if t == "h2"]
    return len(names) == 2 and len(set(names)) == 2 and all(name in headings and name is not None for name in names)

root = Path(__file__).parent
assert expected_markers((root / "example.html").read_text(encoding="utf-8"))
assert not expected_markers((root / "comparison.html").read_text(encoding="utf-8"))
