#!/usr/bin/env python3
"""Compare the pinned Kling docs schema snapshot against the live docs build.

The pytest suite never touches the network, so this upstream-drift monitor
lives here instead of as an always-skipped test: run it by hand when
refreshing tests/fixtures/kling_official/schema_snapshot.json.
"""

from __future__ import annotations

import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
FIXTURE = PROJECT_ROOT / "tests" / "fixtures" / "kling_official" / "schema_snapshot.json"
DOCS_URL = "https://kling.ai/document-api/api/video/3-0-turbo/text-to-video"


def main() -> int:
    expected = json.loads(FIXTURE.read_text(encoding="utf-8"))
    parsed = urllib.parse.urlparse(DOCS_URL)
    if parsed.scheme not in ("http", "https"):
        raise ValueError(f"Unsupported URL scheme: {parsed.scheme}")
    with urllib.request.urlopen(parsed.geturl(), timeout=20) as response:
        html = response.read().decode("utf-8", errors="ignore")
    match = re.search(r'<meta name="buildId" content="([^"]+)"', html)
    if not match:
        print("Kling official docs HTML no longer exposes buildId; refresh schema fixture.")
        return 1
    if match.group(1) != expected["build_id"]:
        print(
            "Kling docs buildId changed "
            f"(fixture {expected['build_id']} != live {match.group(1)}); refresh schema fixture."
        )
        return 1
    print(f"Kling docs buildId matches the fixture: {expected['build_id']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
