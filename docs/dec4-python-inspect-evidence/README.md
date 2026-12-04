# Read saved pip inspect inventories as evidence, not validation

The [pip inspect report format](https://pip.pypa.io/en/stable/reference/inspect-report/) describes the version, installed distributions and environment marker context. Only the supported report format is compared. The examples compare normalized distribution names and recorded versions; they do not resolve requirements or establish that a distribution can be imported. Environment changes are reported next to, not as, package changes. The fixtures are synthetic and omit URLs, locations, and private information.

Run from the repository root: `python3 -I docs/dec4-python-inspect-evidence/verify.py`.
