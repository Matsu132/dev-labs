from pathlib import Path
import json


def result(runtime, major, minor):
    if (type(runtime) is not int or runtime not in (17, 21)
            or type(major) is not int or type(minor) is not int
            or not 45 <= major <= 65 or not 0 <= minor <= 65535):
        return "unsupported"
    if major >= 56:
        if minor == 65535:
            return "preview"
        if minor != 0:
            return "unsupported"
    return "within-range" if major <= {17: 61, 21: 65}[runtime] else "outside-range"


def main():
    fixtures = Path(__file__).with_name("cases.json")
    with fixtures.open("rb") as source:
        raw = source.read(16385)
    if len(raw) > 16384:
        raise SystemExit("fixture exceeds 16 KiB")
    cases = json.loads(raw)
    for i, case in enumerate(cases, 1):
        expected = case["want"]
        outcome = result(**{k: v for k, v in case.items() if k != "want"})
        if outcome != expected:
            raise SystemExit(f"case {i} did not match")
    print(f"{len(cases)} synthetic cases passed")


if __name__ == "__main__":
    main()
