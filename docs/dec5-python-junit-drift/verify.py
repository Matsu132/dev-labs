from xml.etree import ElementTree

def signature(node):
    is_case = node.tag == "testcase"
    attrs = tuple(sorted(
        (key, value) for key, value in node.attrib.items()
        if not (is_case and key == "time")
    ))
    return node.tag, attrs, node.text, node.tail, tuple(signature(child) for child in node)

def parse_synthetic(xml):
    root = ElementTree.fromstring(xml)
    if root.tag != "testsuite":
        raise ValueError("expected one testsuite")
    ids = set()
    for case in root.findall("testcase"):
        key = (case.get("classname"), case.get("name"))
        if not all(key) or key in ids:
            raise ValueError("missing or duplicate test identifier")
        ids.add(key)
    return signature(root)

baseline = '<testsuite name="demo"><testcase classname="sample" name="one" time="0.02"/></testsuite>'
for variant, expected in [
    (baseline.replace("0.02", "0.05"), True),
    (baseline.replace('time="0.02"/>', 'time="0.05"><skipped/></testcase>'), False),
    (baseline.replace('time="0.02"/>', 'time="0.05"><failure/></testcase>'), False),
    (baseline.replace('time="0.02"', 'time="0.05" custom="changed"'), False),
]:
    result = parse_synthetic(baseline) == parse_synthetic(variant)
    if result is not expected:
        raise AssertionError((result, expected))
    print("same" if result else "different")
for invalid in [
    baseline.replace(' name="one"', ''),
    baseline.replace("</testsuite>", '<testcase classname="sample" name="one"/></testsuite>'),
]:
    try:
        parse_synthetic(invalid)
    except ValueError:
        print("invalid identity")
    else:
        raise AssertionError("expected invalid identity")
