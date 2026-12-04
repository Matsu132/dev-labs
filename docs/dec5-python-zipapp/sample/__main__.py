from argparse import ArgumentParser

parser = ArgumentParser()
parser.add_argument("aisle", choices=["west", "east"])
print("aisle=" + parser.parse_args().aisle)
