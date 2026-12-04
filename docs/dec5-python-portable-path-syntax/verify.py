from pathlib import PurePosixPath, PureWindowsPath

cases = [
    (PureWindowsPath(r"C:\notes\memo.txt"), "C:", True, "memo.txt"),
    (PureWindowsPath(r"C:notes\memo.txt"), "C:", False, "memo.txt"),
    (PurePosixPath("/notes/memo.txt"), "", True, "memo.txt"),
]
for path, drive, absolute, basename in cases:
    actual = path.drive, path.is_absolute(), path.name
    if actual != (drive, absolute, basename):
        raise AssertionError(actual)
    print(type(path).__name__, actual)
