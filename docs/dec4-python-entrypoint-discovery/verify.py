from importlib.metadata import Distribution
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as folder:
    dist = Path(folder) / "fixture_demo-1.0.dist-info"
    dist.mkdir()
    (dist / "entry_points.txt").write_text(
        "[fixture.converters]\nsample = fixture_missing_for_example:run\n"
        "[fixture.reporters]\nsummary = fixture_missing_for_example:report\n",
        encoding="utf-8",
    )
    entries = Distribution.at(dist).entry_points
    found = [(entry.name, entry.value) for entry in entries.select(group="fixture.converters")]
    assert found == [("sample", "fixture_missing_for_example:run")]
    assert not (Path(folder) / "fixture_missing_for_example.py").exists()
    assert not entries.select(group="fixture.unknown")
    print(found)
# We never call EntryPoint.load or add the directory to sys.path.
