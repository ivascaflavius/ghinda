"""What moves: the windows of the cover by season, the light of its lamp, the
garland, the corn in heaps and the tally stick with its knife. And the second
sheet of emblems."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

from pictures import ART, OUT, each_on, off_magenta, save
from props import from_grid

SIZE = (1180, 2098)  # of cover-tall, so that each of these lies on it in the same way
WINDOW = (310, 680, 590, 1160)  # where its panes are, on the sheet
SEASONS = ('primavara', 'vara', 'toamna')


def on_cover(name):
    return np.array(Image.open(ART / 'coperta' / f'{name}.jpg').convert('RGB')).astype(np.float32)


def windows():
    """Only the panes: everything round them is the same on all four sheets."""
    sheets = [on_cover('cover-tall')] + [on_cover(f'cover-tall-{season}') for season in SEASONS]
    left, top, right, bottom = WINDOW
    night = np.zeros(sheets[0].shape[:2], bool)
    for one in sheets:
        night[top:bottom, left:right] |= (one[:, :, 2] > one[:, :, 0] + 9)[top:bottom, left:right]
    night = ndimage.binary_closing(night, iterations=3)
    names, _ = ndimage.label(ndimage.binary_opening(night, iterations=3))
    sizes = np.bincount(names.ravel())
    panes = ndimage.binary_fill_holes(np.isin(names, [i for i in range(1, len(sizes)) if sizes[i] > 1500]))
    soft = ndimage.gaussian_filter(ndimage.binary_dilation(panes, iterations=2).astype(np.float32), 1.2) * 255
    for name, one in zip(('geam', *SEASONS), sheets):
        colour = np.zeros_like(one) if name == 'geam' else one
        whole = Image.fromarray(np.dstack([colour, soft]).clip(0, 255).astype(np.uint8), 'RGBA').resize(SIZE, Image.LANCZOS)
        pixels = np.array(whole)
        pixels[pixels[:, :, 3] == 0] = 0
        save(Image.fromarray(pixels, 'RGBA'), f'coperta/{name}', 74)


def falling():
    """What falls past the window: tiles that go on into each other."""
    rng = np.random.default_rng(12)

    def tile(name, count, draw, wide=240, high=240):
        img = Image.new('RGBA', (wide * 3, high * 3))
        d = ImageDraw.Draw(img)
        for x, y, r in zip(rng.uniform(0, wide, count), rng.uniform(0, high, count), rng.uniform(0, 1, count)):
            for dx in (0, wide, 2 * wide):
                for dy in (0, high, 2 * high):
                    draw(d, x + dx, y + dy, r)
        save(img.filter(ImageFilter.GaussianBlur(.6)).crop((wide, high, 2 * wide, 2 * high)), f'coperta/{name}', 80)

    def flake(d, x, y, r):
        s = 1.6 + 3 * r
        d.ellipse((x - s, y - s, x + s, y + s), fill=(240, 246, 250, int(150 + 90 * r)))

    def drop(d, x, y, r):
        d.line((x, y, x - 5, y + 18 + 14 * r), fill=(200, 218, 232, int(90 + 90 * r)), width=2)

    def petal(d, x, y, r):
        s = 3 + 3 * r
        d.ellipse((x - s, y - s * .6, x + s, y + s * .6), fill=(250, 224, 226, 235))

    def firefly(d, x, y, r):
        for s, a in ((9, 40), (6, 80), (3, 230)):
            d.ellipse((x - s, y - s, x + s, y + s), fill=(232, 240, 130, a))

    tile('iarna-cade', 46, flake)
    tile('toamna-cade', 40, drop)
    tile('primavara-cade', 9, petal)
    tile('vara-cade', 7, firefly)


def lamplight():
    for name, size, (x, y), r in (('tall', (118, 210), (.537, .497), 46), ('wide', (210, 118), LAMP_WIDE, 40)):
        yy, xx = np.mgrid[:size[1], :size[0]]
        far = np.hypot(xx - x * size[0], yy - y * size[1]) / r
        alpha = np.clip(1 - far, 0, 1) ** 2 * 150
        save(Image.fromarray(np.dstack([np.full_like(far, 255), np.full_like(far, 196), np.full_like(far, 92), alpha]).astype(np.uint8), 'RGBA'), f'coperta/lumina-{name}', 80)


LAMP_WIDE = (.677, .6)


def emblems():
    names = ['raboj/intoarcere', 'raboj/mustata', 'raboj/cuvant', 'raboj/cinstit', 'raboj/lacatus', 'raboj/gazde', 'raboj/noapte', 'icons/provocare', 'icons/provocare-gata', 'icons/album', 'icons/revansa', 'icons/drum']
    for name, one in zip(names, from_grid('semne/emblems-2', 4, 3)):
        if not name:
            continue
        one.thumbnail((120, 120), Image.LANCZOS)
        save(one, name, 82)


def garland_and_corn():
    sheet = off_magenta('masa/ghirlanda-boabe')
    h, w = sheet.shape[:2]
    for name, (x, y), size in (('things/ghirlanda', (0, 0), 360), ('things/gramada-1', (1, 0), 84), ('things/gramada-2', (0, 1), 130), ('things/gramada-3', (1, 1), 180)):
        one = Image.fromarray(sheet[y * h // 2:(y + 1) * h // 2, x * w // 2:(x + 1) * w // 2], 'RGBA')
        one = one.crop(Image.fromarray((np.array(one)[:, :, 3] > 40).astype(np.uint8) * 255).getbbox())
        one.thumbnail((size, size), Image.LANCZOS)
        save(one, name, 84)


def stick():
    sheet = off_magenta('camera/raboj-cutit')
    long, knife, *chips = each_on(sheet, 10, 900)
    long, knife = sorted([long, knife] + chips, key=lambda one: -one.width)[:2]
    chips = [one for one in [*chips, long, knife] if one.width < 300]
    for name, one, size in (('bat', long, 1300), ('cutit', knife, 420), ('aschie-1', chips[0], 60), ('aschie-2', chips[3], 60), ('aschie-3', chips[5], 60)):
        one.thumbnail((size, size), Image.LANCZOS)
        save(one, f'things/{name}', 82)


def main():
    (OUT / 'coperta').mkdir(exist_ok=True)
    windows()
    falling()
    lamplight()
    emblems()
    garland_and_corn()
    stick()


if __name__ == '__main__':
    main()
