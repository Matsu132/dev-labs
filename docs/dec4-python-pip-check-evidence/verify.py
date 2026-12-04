from pathlib import Path
import subprocess
import sys
import tempfile
import venv

def run(*args):
    return subprocess.run(args, check=False, text=True, capture_output=True, timeout=20)

if run(sys.executable, "-I", "-m", "pip", "--version").returncode:
    print("verification deferred: no existing pip")
    raise SystemExit(0)

def dist_info(site, name, version, requirement=None):
    folder = site / f"{name.replace('-', '_')}-{version}.dist-info"
    folder.mkdir()
    headers = ["Metadata-Version: 2.1", f"Name: {name}", f"Version: {version}"]
    if requirement:
        headers.append(f"Requires-Dist: {requirement}")
    (folder / "METADATA").write_text("\n".join(headers) + "\n\n", encoding="utf-8")

for scenario, dependency, expected, phrase in [
    ("compatible", "2.0", 0, "no broken requirements"),
    ("missing", None, 1, "not installed"),
    ("incompatible", "1.0", 1, "but you have"),
]:
    with tempfile.TemporaryDirectory(prefix="pip-check-synthetic-") as root:
        venv.EnvBuilder(with_pip=False, system_site_packages=False).create(root)
        folder = Path(root)
        target = folder / ("Scripts/python.exe" if sys.platform == "win32" else "bin/python")
        location = run(str(target), "-I", "-c",
                       "import sysconfig; print(sysconfig.get_path('purelib'))")
        assert location.returncode == 0
        site = Path(location.stdout.strip()).resolve()
        assert site.is_relative_to(folder.resolve()) and site.is_dir()
        dist_info(site, "fixture-app", "1.0", "fixture-dependency>=2")
        if dependency:
            dist_info(site, "fixture-dependency", dependency)
        result = run(sys.executable, "-I", "-m", "pip", "--python", str(target), "check")
        diagnostic = (result.stdout + result.stderr).lower()
        if "no such option: --python" in diagnostic:
            print("verification deferred: existing pip lacks --python")
            raise SystemExit(0)
        assert result.returncode == expected and phrase in diagnostic, (scenario, diagnostic)
        print(f"{scenario}: exit {result.returncode}, expected reason")
