#!/usr/bin/env python3
"""Fail when the purged Tabler CSS is missing a class used by the built site."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "personal-website"
FULL = SITE / "assets/vendor/tabler/tabler.full.css"
PURGED = SITE / "assets/vendor/tabler/tabler.min.css"

TEXT_SUFFIXES = {".html", ".md", ".js", ".toml"}
SCAN_DIRS = [
    SITE / "public",
    SITE / "layouts",
    SITE / "assets/js",
    SITE / "content",
]
PUBLIC = SITE / "public"

CLASS_ATTR = re.compile(r'class="([^"]+)"')
CLASS_TOKEN = re.compile(r"[A-Za-z_][\w-]*")
CSS_CLASS = re.compile(r"\.([A-Za-z_][\w-]*)")

# Classes added at runtime and therefore invisible to a static scan.
SAFELIST = {
    "text-danger",
    "text-success",
    "show",
    "fw-bold",
    "small",
    "list-group-item-action",
    "is-invalid",
    "is-valid",
    "btn-loading",
    "collapsing",
    "active",
    "disabled",
}

# The class only has rules under dark navbar themes, which this site does not
# enable, so PurgeCSS drops it intentionally.
IGNORE = {"navbar-brand-autodark"}


def used_classes() -> set[str]:
    classes: set[str] = set()
    for directory in SCAN_DIRS:
        if not directory.exists():
            continue
        for path in directory.rglob("*"):
            if not path.is_file() or path.suffix not in TEXT_SUFFIXES:
                continue
            # public carries only rendered HTML for this check; vendor JS from
            # earlier builds is not shipped and would add unrelated classes.
            if directory == PUBLIC and path.suffix != ".html":
                continue
            text = path.read_text(errors="ignore")
            for match in CLASS_ATTR.finditer(text):
                classes.update(CLASS_TOKEN.findall(match.group(1)))
            if path.suffix == ".js":
                for match in re.finditer(r'className\s*=\s*"([^"]+)"', text):
                    classes.update(CLASS_TOKEN.findall(match.group(1)))
    return classes | SAFELIST


def css_classes(path: Path) -> set[str]:
    return set(CSS_CLASS.findall(path.read_text(errors="ignore")))


def main() -> int:
    if not FULL.exists() or not PURGED.exists():
        print("Missing tabler.full.css or tabler.min.css", file=sys.stderr)
        return 1

    used = used_classes()
    full = css_classes(FULL)
    purged = css_classes(PURGED)

    # Only Tabler-owned classes need to be present in the purged file; classes
    # defined in site.css are intentionally absent from Tabler.
    missing = sorted((used & full) - purged - IGNORE)
    if missing:
        print(
            "Purged Tabler CSS is missing classes used by the site:",
            " ".join(missing),
            "\nRun scripts/purge-tabler.sh and commit the result.",
            sep="\n",
            file=sys.stderr,
        )
        return 1

    print(f"Purged Tabler CSS covers {len(used & full)} used Tabler classes.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
