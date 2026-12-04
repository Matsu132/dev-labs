import argparse
import json

parser = argparse.ArgumentParser(prog="sample")
parser.add_argument("--shelf", required=True, choices=["west", "east"])
args = parser.parse_args()
print(json.dumps({"shelf": args.shelf}))
