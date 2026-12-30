#!/usr/bin/env python3
"""INSTALL.md prints commands with versions, and they must be those of the release.

    tools/check-install.py                     one version everywhere, not older than
                                               the last release (on every change)
    tools/check-install.py --release v0.1.24   that release (when publishing)
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OURS = re.compile(r"paleocomputing/[a-z0-9-]+:v([0-9.]+[0-9])|paleocomputing/charts/[a-z0-9-]+ --version ([0-9.]+[0-9])")
UNPINNED = re.compile(r"paleocomputing/charts/[a-z0-9-]+(?! --version [0-9])(?![a-z0-9-])|paleocomputing/[a-z0-9-]+:(?!v[0-9])\S+|<version>|:latest")
KEY = lambda v: tuple(map(int, v.split(".")))


def problems(text: str, release: str | None, last: str) -> list[str]:
    bad = [f"no version: {m.group(0)}" for m in UNPINNED.finditer(text)]
    versions = {a or b for a, b in OURS.findall(text)}
    if len(versions) != 1:
        return bad + [f"one version is expected, found: {', '.join(sorted(versions)) or 'none'}"]
    version = versions.pop()
    if release and version != release:
        bad.append(f"the release is {release}, the commands install {version}")
    if not release and KEY(version) < KEY(last):
        bad.append(f"the commands install {version}, but {last} is already released")
    return bad


def last_release() -> str:
    out = subprocess.run(["git", "ls-remote", "--tags", "https://github.com/tym83/paleocomputing"],
                         check=True, capture_output=True, text=True).stdout
    return max(re.findall(r"refs/tags/v(\d+\.\d+\.\d+)$", out, re.M), key=KEY)


def main() -> int:
    release = sys.argv[2].removeprefix("v") if sys.argv[1:2] == ["--release"] else None
    text = (ROOT / "INSTALL.md").read_text(encoding="utf-8")
    last = "0.0.0" if release else last_release()
    bad = problems(text, release, last)
    # The check has to notice what it is for.
    version = next(a or b for a, b in OURS.findall(text))
    for broken in (text.replace(version, "0.0.1", 1), text + "\nghcr.io/tym83/paleocomputing/labs-web:latest\n"):
        if not problems(broken, release, last):
            bad.append("the check does not notice a wrong version")
    if not problems(text, "999.0.0", last):
        bad.append("the check does not notice another release")
    print("\n".join(f"❌ INSTALL.md: {b}" for b in bad) or f"INSTALL.md installs {version} everywhere ✅")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
