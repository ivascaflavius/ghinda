"""Writes the list of files that work offline into sw.js, and the pictures to
fetch first into js/pictures.js. Run it after adding
or removing anything; tests/release.test.js notices when it's forgotten.

    python3 tools/list_files.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Fetched when they're needed, and kept from then on (see fetch in sw.js).
LATER = {f'images/places/{who}-{season}.webp' for who in ('florea', 'vasile', 'patru', 'ileana', 'hans', 'aron') for season in ('primavara', 'vara', 'toamna', 'iarna')}
LATER |= {'images/table-wide-mare.webp', 'images/cover-wide-mare.webp'}  # only on large screens

(ROOT / 'js' / 'pictures.js').touch()
files = ['./', 'index.html', 'style.css', 'manifest.webmanifest']
for folder in ('fonts', 'icons', 'images', 'js', 'sounds'):
    files += sorted(str(p.relative_to(ROOT)) for p in (ROOT / folder).rglob('*') if p.is_file() and p.suffix != '.txt')
lines = ''.join(f"  '{f}',\n" for f in files if f not in LATER)
sw = ROOT / 'sw.js'

# What's fetched before the cover is shown, and what follows while somebody is
# already looking round.
SOON = ('images/muzeu/', 'images/obiceiuri/', 'images/calendar/', 'images/afara/', 'images/harta/', 'images/despre/', 'images/raboj/', 'images/places/', 'images/targ/')
pictures = [f for f in files if f.startswith('images/') and f not in LATER]
rows = lambda some: ''.join(f"  '{f.removeprefix('images/')}',\n" for f in some)
(ROOT / 'js' / 'pictures.js').write_text(f'''// pictures.js
// Made by tools/list_files.py. Don't edit by hand.

export const FIRST = [
{rows(f for f in pictures if not f.startswith(SOON))}];
export const REST = [
{rows(f for f in pictures if f.startswith(SOON))}];
''')
sw.write_text(re.sub(r'FILES = \[[^\]]*\]', lambda _: f'FILES = [\n{lines}]', sw.read_text()))
