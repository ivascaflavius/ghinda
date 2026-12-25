"""Makes everything in images/ and icons/ except the cards, from art/.

    python3 tools/prepare_pictures.py      (needs pillow, numpy, cairosvg, fonttools, brotli)
"""
import io
from pathlib import Path

import cairosvg
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
ART, OUT, ICONS = ROOT / 'art', ROOT / 'images', ROOT / 'icons'
# The centre of each face and how much to show around it, on the 2048 px originals.
FACES = {'florea': (1030, 590), 'vasile': (1030, 560), 'patru': (1030, 540), 'ileana': (1010, 560), 'hans': (1010, 520), 'aron': (1030, 600)}
FACE = 1130


def save(img, name, quality=80):
    path = OUT / f'{name}.webp'
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, quality=quality, method=6)
    print(f'{name:28} {img.width}x{img.height} {path.stat().st_size // 1024} KB')


def people():
    for path in sorted((ART / 'people').glob('*.webp')):
        img = Image.open(path).convert('RGBA')
        x, y = FACES[path.stem.split('-')[0]]
        half = FACE // 2
        face = img.crop((x - half, max(0, y - half), x + half, max(0, y - half) + FACE))
        save(face.resize((300, 300), Image.LANCZOS), f'people/{path.stem}')


def tables():
    save(Image.open(ART / 'table-tall.jpg').resize((900, 1600), Image.LANCZOS), 'table-tall', 68)
    save(Image.open(ART / 'table-wide.jpg').resize((1920, 1080), Image.LANCZOS), 'table-wide', 66)


def cover():
    img = Image.open(ART / 'cover.jpg')
    w, h = img.size
    img = img.crop((round(.018 * w), round(.026 * h), round(.982 * w), round(.974 * h)))
    save(img.resize((1600, round(1600 * img.height / img.width)), Image.LANCZOS), 'cover', 70)
    return img


KERNEL = (.22, .73, .43, 1)  # where one corn kernel lies by itself


def things():
    img = Image.open(ART / 'things.webp').convert('RGBA')
    alpha = np.array(img)[:, :, 3] > 40
    labels, count = ndimage.label(ndimage.binary_dilation(alpha, iterations=9))
    found = [s for s in ndimage.find_objects(labels) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 8000]
    assert len(found) == 6, len(found)
    found.sort(key=lambda s: (s[0].start > 460, s[1].start))
    for name, spot in zip(['boabe', 'cana', 'sticla', 'lampa', 'tablita', 'raboj'], found):
        one = img.crop((spot[1].start, spot[0].start, spot[1].stop, spot[0].stop))
        if name != 'boabe':
            one.thumbnail((300, 340), Image.LANCZOS)
            save(one, f'things/{name}')
        else:  # a single one, from the bottom of the heap
            x0, y0, x1, y1 = KERNEL
            kernel = one.crop((round(x0 * one.width), round(y0 * one.height), round(x1 * one.width), round(y1 * one.height)))
            # Without the tips of its neighbours.
            labels, _ = ndimage.label(np.array(kernel)[:, :, 3] > 40)
            whole = labels == np.argmax(np.bincount(labels.ravel())[1:]) + 1
            pixels = np.array(kernel)
            pixels[~ndimage.binary_dilation(whole)] = 0
            kernel = Image.fromarray(pixels, 'RGBA')
            save(kernel.crop(kernel.getbbox()), 'things/bob', 86)


def more_things():
    img = Image.open(ART / 'things-2.webp').convert('RGBA')
    labels, _ = ndimage.label(ndimage.binary_dilation(np.array(img)[:, :, 3] > 40, iterations=5))
    found = [(s, i + 1) for i, s in enumerate(ndimage.find_objects(labels)) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 8000]
    assert len(found) == 8, len(found)
    found.sort(key=lambda f: (f[0][0].start > 750, f[0][1].start))
    for name, (spot, label) in zip(['pisica', 'pisica-spate', 'pahare', 'slanina', 'paine', 'pipa', 'stergar', 'ardei'], found):
        pixels = np.array(img)[spot]
        pixels[labels[spot] != label] = 0  # nothing of its neighbours
        one = Image.fromarray(pixels, 'RGBA')
        one.thumbnail((340, 380), Image.LANCZOS)
        save(one, f'things/{name}')


# The hole for the head, on the picture cut at 480, 60 and drawn 810 wide.
HATS = {
    'palarie-paie': ('vasile', [(205, 345), (222, 300), (240, 270), (270, 250), (310, 237), (375, 230), (440, 233), (490, 243), (530, 258), (560, 285), (580, 305), (605, 345), (622, 375), (622, 420), (600, 482), (590, 525), (225, 525), (222, 480), (200, 430), (193, 380)]),
    'palarie-neagra': ('aron', [(196, 352), (213, 328), (225, 305), (242, 290), (300, 280), (375, 275), (450, 270), (510, 268), (545, 272), (572, 290), (602, 325), (624, 345), (636, 375), (645, 410), (640, 470), (590, 525), (240, 525), (218, 480), (198, 430), (192, 385)]),
}

# The lower edge of what's nearest to us: the crown and the lip of the brim.
LIPS = {
    'palarie-paie': [(30, 352), (60, 330), (100, 300), (160, 268), (222, 248), (300, 235), (375, 230), (450, 233), (530, 247), (600, 266), (670, 292), (730, 320), (782, 348)],
    'palarie-neagra': [(55, 338), (90, 312), (140, 295), (225, 291), (300, 282), (375, 277), (450, 272), (510, 269), (575, 271), (640, 279), (700, 293), (735, 306), (765, 320)],
}


def hats():
    """Taken off the men who wear them. What was the head is the dark inside."""
    for name, (person, hole) in HATS.items():
        img = Image.open(ART / 'people' / f'{person}-normal.webp').convert('RGBA').crop((480, 60, 1560, 760))
        spots = [(x * 4 / 3, y * 4 / 3) for x, y in hole]
        inside = Image.new('L', img.size)
        ImageDraw.Draw(inside).polygon(spots, fill=255)
        inside = inside.filter(ImageFilter.GaussianBlur(2))
        # One layer goes behind the paper's corner, with the dark inside, and one
        # in front of it, so the hat sits on the corner as on a head.
        dark = Image.new('RGBA', img.size, (38, 23, 12, 255))
        lip = [(x * 4 / 3, y * 4 / 3) for x, y in LIPS[name]]
        near = Image.new('L', img.size)
        ImageDraw.Draw(near).polygon([(0, 0), (0, lip[0][1]), *lip, (img.width, lip[-1][1]), (img.width, 0)], fill=255)
        front = Image.composite(img, Image.new('RGBA', img.size), near.filter(ImageFilter.GaussianBlur(1)))
        img = Image.composite(dark, img, inside)
        # Nothing of the shoulders below the brim.
        low = 655 if person == 'vasile' else 560
        box = None
        for layer, suffix in ((img, ''), (front, '-fata')):
            pixels = np.array(layer)
            pixels[low:, :, 3] = 0
            layer = Image.fromarray(pixels, 'RGBA')
            box = box or layer.getbbox()
            layer = layer.crop(box)
            layer.thumbnail((420, 420), Image.LANCZOS)
            save(layer, f'things/{name}{suffix}')


def chest():
    """Cut apart, so the drawers can stand in two columns or three."""
    img = Image.open(ART / 'chest.jpg')
    for i in range(6):
        x, y = (218, 890)[i % 2], (420, 948, 1476)[i // 2]
        save(img.crop((x, y, x + 624, y + 472)).resize((460, 348), Image.LANCZOS), f'chest/sertar-{i + 1}', 76)
    save(img.crop((108, 216, 1620, 373)).resize((1000, 104), Image.LANCZOS), 'chest/capac', 72)
    save(img.crop((118, 1952, 1612, 2150)).resize((1000, 132), Image.LANCZOS), 'chest/picioare', 72)
    save(img.crop((230, 902, 830, 938)), 'chest/lemn', 70)


# Who is from where.
PLACES = {'florea': 'crisana', 'vasile': 'stana', 'patru': 'banat', 'ileana': 'maramures', 'hans': 'sibiu', 'aron': 'harghita'}


def places():
    for who, name in PLACES.items():
        img = Image.open(ART / 'places' / f'{name}.jpg')
        w, h = img.size
        # Some have a border drawn round them: the same cut takes it off all.
        img = img.crop((round(.035 * w), round(.14 * h), round(.965 * w), round(.94 * h)))
        wide = min(img.width, round(img.height * 420 / 220))
        tall = round(wide * 220 / 420)
        x, y = (img.width - wide) // 2, img.height - tall
        img = img.crop((x, y, x + wide, y + tall))
        save(img.resize((420, 220), Image.LANCZOS), f'places/{who}-mic', 72)
        # As wide as it goes: what stands around the table.
        img = Image.open(ART / 'places' / f'{name}.jpg')
        img = img.crop((round(.035 * w), round(.09 * h), round(.965 * w), round(.86 * h)))
        save(img.resize((1200, round(1200 * img.height / img.width)), Image.LANCZOS), f'places/{who}-mare', 66)
    img = Image.open(ART / 'wedding.jpg')
    w, h = img.size
    img = img.crop((round(.018 * w), round(.026 * h), round(.982 * w), round(.974 * h)))
    save(img, 'wedding', 68)


def font(name, size):
    f = TTFont(ROOT / 'fonts' / f'{name}.woff2')
    f.flavor = None
    data = io.BytesIO()
    f.save(data)
    data.seek(0)
    return ImageFont.truetype(data, size)


def words(draw, at, text, name, size, fill):
    """The letters are spread over two files: plain ones, and ă ș ț."""
    plain, extra = (font(f'{name.replace("*", part)}', size) for part in ('latin', 'latin-ext'))
    x, y = at
    for letter in text:
        f = extra if letter in 'ășțĂȘȚ' else plain
        draw.text((x, y), letter, font=f, fill=fill, anchor='ls')
        x += f.getlength(letter)


def share(img):
    """The picture shown when somebody shares the link."""
    w, h = img.size
    tall = round(w / 2)
    img = img.crop((0, (h - tall) // 2 - 40, w, (h - tall) // 2 - 40 + tall)).resize((1280, 640), Image.LANCZOS)
    shade = Image.new('L', (1280, 640), 0)
    ImageDraw.Draw(shade).ellipse([-420, -330, 700, 420], fill=190)
    img.paste((24, 15, 8), mask=shade.filter(ImageFilter.GaussianBlur(90)))
    draw = ImageDraw.Draw(img)
    words(draw, (52, 150), 'Ghindă', 'abril-fatface-*-400-normal', 118, (250, 238, 212))
    words(draw, (58, 208), 'Jocuri de cărți de peste munți', 'alegreya-sans-*-700-normal', 33, (244, 224, 186))
    img.save(ART / 'share.jpg', quality=84)


def icons():
    ICONS.mkdir(exist_ok=True)
    for size in (180, 192, 512):
        cairosvg.svg2png(url=str(ICONS / 'icon.svg'), write_to=str(ICONS / f'icon-{size}.png'), output_width=size)


if __name__ == '__main__':
    people()
    tables()
    share(cover())
    things()
    more_things()
    hats()
    chest()
    places()
    icons()
