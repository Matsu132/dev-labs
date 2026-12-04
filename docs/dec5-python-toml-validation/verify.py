import tomllib

def classify(document):
    try:
        parsed = tomllib.loads(document)
    except tomllib.TOMLDecodeError:
        return "INVALID_TOML"
    tool = parsed.get("tool")
    demo = tool.get("demo") if isinstance(tool, dict) else None
    labels = demo.get("labels") if isinstance(demo, dict) else None
    if not isinstance(labels, list) or not all(isinstance(label, str) for label in labels):
        return "INVALID_LABELS"
    return "OK"

cases = [
    ('labels = ["west", "east"]', "OK"),
    ('labels = ["west"]\nlabels = ["east"]', "INVALID_TOML"),
    ('labels = "west"', "INVALID_LABELS"),
]
for body, expected in cases:
    result = classify("[tool.demo]\n" + body)
    if result != expected:
        raise AssertionError((expected, result))
    print(result)
