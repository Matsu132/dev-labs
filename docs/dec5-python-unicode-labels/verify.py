import unicodedata

def check_display_labels(labels, *, nfc=False):
    exact = {}
    normalized = {}
    results = []
    for index, value in enumerate(labels):
        key = unicodedata.normalize("NFC", value) if nfc else value
        if value in exact:
            results.append(("EXACT_DUPLICATE", index, exact[value]))
        elif nfc and key in normalized:
            results.append(("NFC_EQUIVALENT", index, normalized[key]))
        exact.setdefault(value, index)
        normalized.setdefault(key, index)
    return results

labels = ["caf\u00e9", "cafe\u0301", "memo", "caf\u00e9"]
original = labels[:]
for mode, expected in [
    (False, [("EXACT_DUPLICATE", 3, 0)]),
    (True, [("NFC_EQUIVALENT", 1, 0), ("EXACT_DUPLICATE", 3, 0)]),
]:
    actual = check_display_labels(labels, nfc=mode)
    if actual != expected or labels != original:
        raise AssertionError("wrong finding or input changed")
    print(mode, actual)
