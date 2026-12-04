from argparse import ArgumentParser, BooleanOptionalAction

parser = ArgumentParser()
parser.add_argument("--summary", action=BooleanOptionalAction, default=None)
for args, configured, expected in [
    ([], True, True),
    ([], False, False),
    (["--summary"], False, True),
    (["--no-summary"], True, False),
]:
    override = parser.parse_args(args).summary
    effective = configured if override is None else override
    if effective is not expected:
        raise AssertionError((args, configured, effective))
    print(args or "omitted", "configured", configured, "=>", effective)
