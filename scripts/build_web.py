"""Assemble the web app into _site/: the page plus the Shroot Python package (run in the browser by Pyodide).

    python scripts/build_web.py && python -m http.server -d _site 8000
"""
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "_site"

shutil.rmtree(SITE, ignore_errors=True)
shutil.copytree(ROOT / "web", SITE)
(SITE / "py" / "shroot").mkdir(parents=True)
files = sorted(p.name for p in (ROOT / "src" / "shroot").glob("*.py") if p.name != "cli.py")
for name in files:
    shutil.copy2(ROOT / "src" / "shroot" / name, SITE / "py" / "shroot" / name)
(SITE / "py" / "manifest.json").write_text(json.dumps(files), encoding="utf-8")
(SITE / ".nojekyll").write_text("", encoding="utf-8")

# Stamp the service worker with a fingerprint of everything published, so a new deploy replaces old caches.
digest = hashlib.sha256()
for f in sorted(p for p in SITE.rglob("*") if p.is_file() and p.name != "sw.js"):
    digest.update(f.relative_to(SITE).as_posix().encode() + f.read_bytes())
sw = SITE / "sw.js"
sw.write_text(sw.read_text(encoding="utf-8").replace("__BUILD__", digest.hexdigest()[:12]), encoding="utf-8")
print(f"Built {SITE} with {len(files)} Python modules")
