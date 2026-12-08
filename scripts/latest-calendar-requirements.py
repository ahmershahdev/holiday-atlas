"""Print candidate dependency pins using the current Python Holidays wheel hash."""

import json
from pathlib import Path
import re
from urllib.request import urlopen


def main():
    with urlopen("https://pypi.org/pypi/holidays/json", timeout=15) as response:
        package = json.load(response)
    version = package["info"]["version"]
    if not re.fullmatch(r"\d+(?:\.\d+)+", version):
        raise ValueError(f"Review the unsupported Python Holidays version {version!r} manually.")
    filename = f"holidays-{version}-py3-none-any.whl"
    wheel = next((entry for entry in package["urls"] if entry["filename"] == filename and not entry["yanked"]), None)
    if not wheel:
        raise ValueError(f"The {version} release has no universal wheel.")
    digest = wheel["digests"]["sha256"]
    if not re.fullmatch(r"[0-9a-f]{64}", digest):
        raise ValueError("Invalid wheel checksum.")
    requirements = Path(__file__).with_name("requirements.txt").read_text(encoding="utf-8")
    for line in requirements.splitlines():
        print(f"holidays=={version} --hash=sha256:{digest}" if line.startswith("holidays==") else line)


if __name__ == "__main__":
    main()
