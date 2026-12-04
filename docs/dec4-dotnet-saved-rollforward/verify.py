from pathlib import Path
import json
import re


def version(value):
    if type(value) is not str or len(value) > 24:
        return None
    if not re.fullmatch(r"(?:0|[1-9][0-9]{0,6})(?:\.(?:0|[1-9][0-9]{0,6})){2}", value):
        return None
    return tuple(map(int, value.split(".")))


def result(config, available):
    if not isinstance(config, dict) or set(config) != {"runtimeOptions"}:
        return "unsupported"
    options = config["runtimeOptions"]
    if not isinstance(options, dict) or set(options) != {"framework", "rollForward"}:
        return "unsupported"
    framework = options["framework"]
    if not isinstance(framework, dict) or set(framework) != {"name", "version"}:
        return "unsupported"
    name, requested = framework["name"], version(framework["version"])
    mode = options["rollForward"]
    if type(name) is not str or not name or requested is None or mode not in ("Disable", "LatestPatch"):
        return "unsupported"
    if not isinstance(available, list) or len(available) > 64:
        return "unsupported"
    matches = []
    for item in available:
        if not isinstance(item, dict) or set(item) != {"name", "version"}:
            return "unsupported"
        if item["name"] != name:
            continue
        candidate = version(item["version"])
        if candidate is None:
            return "unsupported"
        if mode == "Disable":
            if candidate == requested:
                matches.append(candidate)
        elif candidate[:2] == requested[:2] and candidate >= requested:
            matches.append(candidate)
    return ".".join(map(str, max(matches))) if matches else "none"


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
