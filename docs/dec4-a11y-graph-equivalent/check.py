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
    names = [a.get("aria-label") for t, a in rows if t == "ul"]
    return "Directed dependencies" in names and all(item in text for item in ("Catalog depends on Parser.", "Fixture depends on Parser."))

root = Path(__file__).parent
assert expected_markers((root / "example.html").read_text(encoding="utf-8"))
assert not expected_markers((root / "comparison.html").read_text(encoding="utf-8"))
