"""Writes the list of files that work offline into sw.js. Run it after adding
or removing anything; tests/release.test.js notices when it's forgotten.

    python3 tools/list_files.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Fetched when they're needed, and kept from then on (see fetch in sw.js).
LATER = {f'images/places/{who}-{season}.webp' for who in ('florea', 'vasile', 'patru', 'ileana', 'hans', 'aron') for season in ('primavara', 'vara', 'toamna', 'iarna')}

files = ['./', 'index.html', 'style.css', 'manifest.webmanifest']
for folder in ('fonts', 'icons', 'images', 'js', 'sounds'):
    files += sorted(str(p.relative_to(ROOT)) for p in (ROOT / folder).rglob('*') if p.is_file() and p.suffix != '.txt')
lines = ''.join(f"  '{f}',\n" for f in files if f not in LATER)
sw = ROOT / 'sw.js'
sw.write_text(re.sub(r'FILES = \[[^\]]*\]', lambda _: f'FILES = [\n{lines}]', sw.read_text()))
