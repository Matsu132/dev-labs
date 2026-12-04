# Distinguish missing installed requirements from incompatible versions

The [pip check reference](https://pip.pypa.io/en/stable/cli/pip_check/) distinguishes a missing distribution from a present but incompatible version; either returns nonzero. This example uses only three temporary virtual environments created without pip and a handful of synthetic METADATA files, no imports of packages, downloads, dependency installations, or changes to the active environment.

If an existing pip is not available or lacks its target interpreter option, the example reports the verification as deferred. When it is available, compare both status and reason rather than inferring from exit status alone.

Run from the repository root: `python3 -I docs/dec4-python-pip-check-evidence/verify.py`.
