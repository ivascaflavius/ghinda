"""Makes the pictures of "Pachetul" from art/pachet: four scenes and the box
the cards are kept in."""
from shutil import copyfile

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from pictures import ART, OUT, each_on, off_magenta

# Scribbles that look like letters, as parts of the picture.
SCRIBBLES = {'jucatori': [(.297, .098, .316, .118)], 'negustor': [(.536, .659, .553, .678)]}


def heal(img, mask):
    return cv2.inpaint(img, ndimage.binary_dilation(mask, iterations=3).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)


def right_suits(img):
    """A few signs on the sheets came out as orange diamonds. In red they pass
    for hearts at this size. The leaves of the old cards do look like spades."""
    part = img[270:560, 1190:2400].astype(int)
    r, g, b = (part[:, :, i] for i in range(3))
    orange = (r - b > 80) & (g - b > 22) & (r - g > 55)
    part[orange] = np.stack([r * .93, g * .42, b * .62], -1)[orange]
    img[270:560, 1190:2400] = part
    return img


def scenes():
    folder = OUT / 'pachet'
    folder.mkdir(exist_ok=True)
    for name in ('atelier', 'teatru', 'negustor', 'jucatori'):
        img = np.array(Image.open(ART / 'pachet' / f'{name}.jpg').convert('RGB'))
        h, w = img.shape[:2]
        for a, b, c, d in SCRIBBLES.get(name, []):
            spot = img[int(b * h):int(d * h), int(a * w):int(c * w)].copy()
            grey = spot.mean(2)
            img[int(b * h):int(d * h), int(a * w):int(c * w)] = heal(spot, grey < np.median(grey) - 22)
        if name == 'atelier':
            img = right_suits(img)
        # Into the paper of the page: the edge is only suggested.
        y, x = np.mgrid[:h, :w]
        edge = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]) / (w * .035)
        alpha = np.clip(edge, 0, 1) ** 1.4 * 255
        Image.fromarray(np.dstack([img, alpha]).astype(np.uint8), 'RGBA').resize((960, 640), Image.LANCZOS).save(folder / f'{name}.webp', quality=78, method=6)
    shut, wide = each_on(off_magenta('pachet/cutie', .3), 2, 5000)
    for one, name in ((shut, 'cutie'), (wide, 'cutie-deschisa')):
        one.resize((420, round(420 * one.height / one.width)), Image.LANCZOS).save(OUT / 'things' / f'{name}.webp', quality=82, method=6)


def notches():
    """Pictures for the tally stick, from what's already there."""
    def fan(cards, name, spread=16):
        img = Image.new('RGBA', (480, 480))
        for i, card in enumerate(cards):
            one = Image.open(OUT / 'mari' / f'{card}.webp').convert('RGBA').resize((190, 309), Image.LANCZOS)
            round_ = Image.new('L', (one.width * 3, one.height * 3), 0)
            ImageDraw.Draw(round_).rounded_rectangle((0, 0, round_.width - 1, round_.height - 1), 40, fill=255)
            one.putalpha(round_.resize(one.size, Image.LANCZOS))
            ImageDraw.Draw(one).rounded_rectangle((0, 0, one.width - 1, one.height - 1), 13, outline=(42, 28, 16, 255), width=4)
            wide = Image.new('RGBA', (480, 900))
            wide.paste(one, (145, 60))
            turned = wide.rotate(-(i - (len(cards) - 1) / 2) * spread, Image.BICUBIC, center=(240, 520))
            img.alpha_composite(turned.crop((0, 20, 480, 500)))
        put(img, name)

    def put(img, name):
        img = img.crop(img.getchannel('A').point(lambda a: 255 if a > 30 else 0).getbbox())
        img.thumbnail((120, 120), Image.LANCZOS)
        img.save(OUT / 'raboj' / f'{name}.webp', quality=84, method=6)

    fan(['verde-as', 'rosu-10'], 'opt', 24)
    fan(['ghinda-2', 'rosu-2', 'duba-2'], 'sase')
    fan(['verde-9', 'rosu-3', 'ghinda-7', 'duba-2'], 'douazeci', 13)
    for source, name in (('things/cana', 'cana'), ('maini/toate', 'maini'), ('maini/inchid', 'inchis'), ('maini/minti', 'prinsi'), ('table/cozonac', 'sarbatori'), ('setari/semne', 'curat'), ('icons/noroc', 'oaspeti'), ('things/cutie-deschisa', 'poveste'), ('icons/harta', 'tinuturi')):
        put(Image.open(OUT / f'{source}.webp').convert('RGBA'), name)
    # Put together by hand, from the single kernel.
    copyfile(ART / 'semne' / 'boabe.webp', OUT / 'raboj' / 'boabe.webp')


def main():
    scenes()
    notches()


if __name__ == '__main__':
    main()
