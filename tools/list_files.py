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
# The cards at their largest, which only "Pachetul" shows. The small one is there until then.
LATER |= {str(p.relative_to(ROOT)) for folder in ('mari', 'mari-franceze') for p in (ROOT / 'images' / folder).glob('*.webp')}
LATER |= {'images/table-wide-mare.webp', 'images/cover-wide-mare.webp'}  # only on large screens

(ROOT / 'js' / 'pictures.js').touch()
files = ['./', 'index.html', 'style.css', 'manifest.webmanifest']
for folder in ('fonts', 'icons', 'images', 'js', 'sounds'):
    files += sorted(str(p.relative_to(ROOT)) for p in (ROOT / folder).rglob('*') if p.is_file() and p.suffix != '.txt')
lines = ''.join(f"  '{f}',\n" for f in files if f not in LATER)
sw = ROOT / 'sw.js'

# What's fetched before the cover is shown, and what follows while somebody is
# already looking round.
SOON = ('images/franceze/', 'images/pachet/', 'images/muzeu/', 'images/obiceiuri/', 'images/tari/', 'images/calendar/', 'images/afara/', 'images/harta/', 'images/despre/', 'images/raboj/', 'images/places/', 'images/targ/')
pictures = [f for f in files if f.startswith('images/') and f not in LATER]
rows = lambda some: ''.join(f"  '{f.removeprefix('images/')}',\n" for f in some)
# Only what the cover is made of is waited for. Every other screen waits for
# its own (arrive in js/main.js), and the rest comes in the order it's likely
# to be needed.
COVER = ('images/cover-', 'images/ghinda.webp', 'images/wood/', 'images/things/calendar.webp', 'images/icons/talanga.webp')
# What the dialogs over the cover show when they open.
NEXT = ('images/hartie', 'images/setari/', 'images/despre/', 'images/chest/sertar-', 'images/cards/semn-', 'images/cards/patina-', 'images/harta/oi', 'images/harta/ornament',
        'images/icons/carti', 'images/icons/noroc', 'images/raboj/blide', 'images/raboj/licitatie', 'images/maini/ultima', 'images/maini/trag', 'images/table/lampa-sus.webp',
        'images/things/bob', 'images/things/cutie.webp', 'images/things/palarie-neagra', 'images/things/pipa')
FACES = [f for f in pictures if f.startswith('images/people/') and not f.endswith('-normal.webp')]
BITES = [f for f in pictures if f.startswith(('images/table/', 'images/blid/', 'images/things/')) and re.search(r'-(\d|gol|goala)\.webp$', f)]
last = lambda f: f.startswith(SOON) or f in FACES or f in BITES
order = ('images/chest/', 'images/room-', 'images/grinda', 'images/hartie', 'images/icons/', 'images/blid/', 'images/things/', 'images/table-', 'images/cards/', 'images/people/')
rank = lambda f: next((i for i, start in enumerate(order) if f.startswith(start)), len(order))
(ROOT / 'js' / 'pictures.js').write_text(f'''// pictures.js
// Made by tools/list_files.py. Don't edit by hand.

export const FIRST = [
{rows(f for f in pictures if f.startswith(COVER))}];
export const NEXT = [
{rows(f for f in pictures if f.startswith(NEXT))}];
export const REST = [
{rows(sorted((f for f in pictures if not f.startswith(COVER + NEXT)), key=lambda f: (last(f), rank(f))))}];
''')
sw.write_text(re.sub(r'FILES = \[[^\]]*\]', lambda _: f'FILES = [\n{lines}]', sw.read_text()))
