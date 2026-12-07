"""Bundle the Chrome extension: the translator popup, packed for "Load unpacked" or the Chrome Web Store.

Run: python scripts/build_extension.py
Writes _extension/ (load it unpacked in chrome://extensions) and _extension.zip (upload it to the
Chrome Web Store). Both are gitignored.

The popup reuses the site's translator modules unchanged. Every JS module that extension/popup.js
imports (followed recursively) is copied at the same path it has in the site, so the relative URLs in
js/translator/dictionary.js still find data/ next to it. Only the data the translator reads is copied.
"""
from __future__ import annotations

import json
import re
import shutil
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "extension"
OUT = ROOT / "_extension"
ZIP = ROOT / "_extension.zip"

# files the translator fetches at runtime (dictionary.js: load())
DATA = ["data/dictionary/core.json", "data/dictionary/strong-verbs.json", "data/alltag.json"]
STYLES = ["css/translator.css"]
IMPORT_RE = re.compile(r"""^\s*import\s+(?:[^'"]*?\s+from\s+)?['"](\.[^'"]+)['"]""", re.M)


def module_closure(entry: Path) -> list[str]:
    """Every relative module `entry` imports, recursively, as site paths (entry sits in the site root)."""
    seen: set[Path] = set()
    todo = [(entry, ROOT)]  # (file, folder its relative imports resolve against)
    while todo:
        f, folder = todo.pop()
        for spec in IMPORT_RE.findall(f.read_text(encoding="utf-8")):
            target = (folder / spec).resolve()
            if not target.exists():
                sys.exit(f"{f.relative_to(ROOT)} imports {spec}, which does not exist in the site")
            if target not in seen:
                seen.add(target)
                todo.append((target, target.parent))
    return sorted(p.relative_to(ROOT).as_posix() for p in seen)


def place_files() -> list[str]:
    alltag = json.loads((ROOT / "data/alltag.json").read_text(encoding="utf-8"))
    ids = [s["id"] for c in alltag.get("chapters", []) for s in c.get("stops", [])]
    return [f"data/places/{i}.json" for i in ids if (ROOT / f"data/places/{i}.json").exists()]


def main() -> None:
    manifest = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns("README.md"))

    # popup.js imports "./js/..." as if it sat in the site root, so the bundle keeps the site's layout
    shared = module_closure(SRC / "popup.js")
    stray = [p for p in shared if not p.startswith("js/")]
    if stray:
        sys.exit(f"popup.js may only import site modules under js/: {stray}")
    files = sorted(set(shared) | set(STYLES) | set(DATA) | set(place_files()))
    for rel in files:
        src = ROOT / rel
        if not src.exists():
            sys.exit(f"missing {rel}")
        dst = OUT / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(OUT.rglob("*")):
            if f.is_file():
                z.write(f, f.relative_to(OUT).as_posix())
    size = ZIP.stat().st_size / 1024
    print(f"built {OUT.name}/ ({len(files)} shared files) and {ZIP.name} ({size:.0f} KB), version {manifest['version']}")


if __name__ == "__main__":
    main()
