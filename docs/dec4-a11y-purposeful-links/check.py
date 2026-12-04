from html.parser import HTMLParser
from json import loads
from pathlib import Path

class Example(HTMLParser):
    def __init__(self):
        super().__init__()
        self.elements = []
        self.text = []
    def handle_starttag(self, tag, attributes):
        self.elements.append((tag, dict(attributes)))
    def handle_data(self, text):
        self.text.append(text)

root = Path(__file__).parent
content = (root / "example.html").read_text(encoding="utf-8")
p = Example()
p.feed(content)
visible = " ".join(p.text)
links = [a.get("href") for tag,a in p.elements if tag=="a"]
assert links == ["valid-catalog.json","review-catalog.json"]
assert "Download a valid catalog fixture (JSON)" in visible
assert "Download a catalog fixture needing review (JSON)" in visible
for link in links:
    content = loads((root / link).read_text())
    assert "tools" in content
