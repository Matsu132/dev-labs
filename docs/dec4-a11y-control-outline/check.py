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
from re import search
def luminance(h):
    values = [int(h[i:i+2], 16) / 255 for i in (0,2,4)]
    linear = [v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4 for v in values]
    return sum(v*k for v,k in zip(linear,(0.2126,0.7152,0.0722)))
def contrast(a,b):
    lo,hi = sorted((luminance(a),luminance(b)))
    return (hi+0.05)/(lo+0.05)
for kind, meets in (("strong",True),("faint",False)):
    color = search(rf"\.{kind}\{{border-color:#([a-f0-9]{{6}})\}}",content).group(1)
    assert (contrast(color,"ffffff")>=3) == meets
