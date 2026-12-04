from pathlib import Path
import json


def result(multi_release, runtime, base, versions):
    if (type(multi_release) is not bool or type(base) is not bool
            or type(runtime) is not int or runtime not in (17, 21)
            or type(versions) is not list or len(versions) > 32
            or any(type(v) is not int or v < 9 for v in versions)):
        return "unsupported"
    eligible = [v for v in versions if v <= runtime] if multi_release else []
    return max(eligible) if eligible else ("base" if base else "none")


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
