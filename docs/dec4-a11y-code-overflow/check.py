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
region = [a for tag,a in p.elements if tag=="div"]
assert region == [{"class":"code-window","role":"region","aria-labelledby":"cli-output","tabindex":"0"}]
assert '<pre><code>' in content and 'overflow-x:auto' in content
assert "Continue with the next field" in visible
