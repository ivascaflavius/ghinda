"""Makes everything in images/ and icons/, and the old letters in fonts/, from
the sheets in art/. The game itself needs none of this: what's made is kept in
the repository.

    pip install -r tools/requirements.txt
    python3 tools/make_images.py                all of it, a few minutes
    python3 tools/make_images.py cards deck     only these, once the rest is there

Each step uses pictures from the ones before it, so the order matters.
"""
import sys
from importlib import import_module
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'images'))
STEPS = ['cards', 'pictures', 'props', 'moments', 'french', 'deck', 'patina', 'lamp']

wanted = sys.argv[1:] or STEPS
unknown = [name for name in wanted if name not in STEPS]
if unknown:
    sys.exit(f"There is no {', '.join(unknown)}. There are: {', '.join(STEPS)}")
for name in STEPS:
    if name in wanted:
        print(f'-- {name}')
        import_module(name).main()
# The lists of what is fetched, and when.
import_module('runpy').run_path(str(HERE / 'list_files.py'))
