"""Makes the pictures of "Pachetul" from art/pachet: four scenes and the box
the cards are kept in.

    python3 tools/prepare_deck.py      (needs pillow, numpy, scipy, opencv-python)
"""
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

from prepare_pictures import ART, OUT, each_on, off_magenta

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


def main():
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
    # The two were seen from opposite sides.
    shut = shut.transpose(Image.FLIP_LEFT_RIGHT)
    for one, name in ((shut, 'cutie'), (wide, 'cutie-deschisa')):
        one.resize((420, round(420 * one.height / one.width)), Image.LANCZOS).save(OUT / 'things' / f'{name}.webp', quality=82, method=6)


if __name__ == '__main__':
    main()
