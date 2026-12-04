from codecs import BOM_UTF8
import json

ordinary = '{"label":"合成"}'.encode("utf-8")
with_bom = BOM_UTF8 + ordinary
invalid = b'{"label":"\xff"}'

assert json.loads(ordinary.decode("utf-8")) == {"label": "合成"}
assert json.loads(ordinary.decode("utf-8-sig")) == {"label": "合成"}
assert json.loads(with_bom.decode("utf-8-sig")) == {"label": "合成"}
try:
    json.loads(with_bom.decode("utf-8"))
except json.JSONDecodeError:
    pass
else:
    raise AssertionError("plain textual JSON did not reject its decoded BOM")
for encoding in ("utf-8", "utf-8-sig"):
    try:
        invalid.decode(encoding, errors="strict")
    except UnicodeDecodeError:
        pass
    else:
        raise AssertionError("invalid bytes must not be replaced")
print("BOM policy and malformed-byte refusal confirmed")
