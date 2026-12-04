from decimal import Decimal, ROUND_HALF_EVEN, ROUND_HALF_UP

scale = Decimal("0.01")
for source, expected in [
    ("1.005", ("1.00", "1.01")),
    ("-1.005", ("-1.00", "-1.01")),
    ("1.006", ("1.01", "1.01")),
]:
    value = Decimal(source)
    actual = tuple(str(value.quantize(scale, rounding=mode)) for mode in
                   [ROUND_HALF_EVEN, ROUND_HALF_UP])
    if actual != expected:
        raise AssertionError((source, actual, expected))
    print(source, actual)
