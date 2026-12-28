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
    save(Image.open(ART / 'table-wide.jpg'), 'table-wide-mare', 62)  # for screens over 2100 px
    whole = Image.open(ART / 'cover-wide.jpg').convert('RGB').resize((520, 292), Image.LANCZOS)  # the sign of the whole screen
    corners = Image.new('L', whole.size, 0)
    ImageDraw.Draw(corners).rounded_rectangle((0, 0, 519, 291), 34, fill=255)
    whole.putalpha(corners)
    save(whole.resize((130, 73), Image.LANCZOS), 'setari/ecran', 82)


def cover():
    save(Image.open(ART / 'cover-tall.jpg').resize((1180, 2098), Image.LANCZOS), 'cover-tall', 72)
    save(Image.open(ART / 'cover-wide.jpg').resize((2100, 1181), Image.LANCZOS), 'cover-wide', 72)
    save(Image.open(ART / 'cover-wide.jpg'), 'cover-wide-mare', 66)
    # The ace being slammed is for shared links.
    img = Image.open(ART / 'cover.jpg')
    w, h = img.size
    img = img.crop((round(.018 * w), round(.026 * h), round(.982 * w), round(.974 * h)))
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
        if name == 'lampa':  # from the side: the table has one seen from above
            continue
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
        if name in ('ardei', 'slanina', 'paine', 'pipa'):  # the table is seen from above
            continue
        one.thumbnail((340, 380), Image.LANCZOS)
        save(one, f'things/{name}')


def cut_out(name, least, join=3):
    """Each separate thing on a sheet, without specks or parts of the others."""
    img = Image.open(ART / f'{name}.webp').convert('RGBA')
    pixels = np.array(img)
    pixels[pixels[:, :, 3] < 12] = 0
    labels, _ = ndimage.label(ndimage.binary_dilation(pixels[:, :, 3] > 60, iterations=join))
    out = []
    for i, spot in enumerate(ndimage.find_objects(labels)):
        if (spot[0].stop - spot[0].start) * (spot[1].stop - spot[1].start) < least:
            continue
        one = pixels[spot].copy()
        one[labels[spot] != i + 1] = 0
        out.append((spot[0].start, spot[1].start, Image.fromarray(one, 'RGBA')))
    return out


def food():
    """All seen from above, for the table."""
    found = cut_out('food', 20000, 9)
    assert len(found) == 12, len(found)
    found.sort(key=lambda f: (round(f[0] / 420), f[1]))
    names = ['slanina', 'paine', 'ceapa', 'rosii', 'branza', 'muraturi', 'nuci', 'sare', 'tava', 'pahar-gol', 'ulcior', 'lampa-sus']
    for name, (_, _, one) in zip(names, found):
        one.thumbnail((120, 120) if name == 'pahar-gol' else (300, 300), Image.LANCZOS)
        save(one, f'table/{name}', 80)


def icons_drawn():
    found = cut_out('icons', 40000)
    assert len(found) == 9, len(found)
    found.sort(key=lambda f: (f[0] // 480, f[1]))
    names = ['harta', 'raboj', 'carte', 'cheie', 'usa', 'carti', 'clepsidra', 'talanga', 'noroc']
    for name, (_, _, one) in zip(names, found):
        one.thumbnail((132, 132), Image.LANCZOS)
        save(one, f'icons/{name}', 84)


def wood_and_paper():
    found = cut_out('wood', 100000)
    assert len(found) == 4, len(found)
    found.sort(key=lambda f: (f[0] // 700, f[1]))
    planks = dict(zip(['stejar', 'rosu', 'nuc', 'placa'], [one for _, _, one in found]))
    for name, one in planks.items():
        if name != 'placa':  # without the carving, for buttons too small for it
            w, h = one.size
            plain = Image.new('RGBA', (w - 2 * 150, h))
            plain.paste(one.crop((0, 0, 26, h)), (0, 0))
            plain.paste(one.crop((176, 0, w - 176, h)), (26, 0))
            plain.paste(one.crop((w - 26, 0, w, h)), (plain.width - 26, 0))
            plain.thumbnail((300, 300), Image.LANCZOS)
            save(plain, f'wood/{name}-simplu', 82)
        one.thumbnail((440, 440), Image.LANCZOS)
        save(one, f'wood/{name}', 82)
    (_, _, sheet), = cut_out('paper', 1000000)
    sheet.thumbnail((900, 1000), Image.LANCZOS)
    save(sheet, 'hartie', 80)


def room():
    """The wall behind the chest. The floor goes on further down, so there's
    room for the menu on it, and the wide one loses some of its bare wall."""
    for name, floor, size, bare in (('tall', 2285, 1000, None), ('wide', 1318, 1900, (880, 1100))):
        img = np.array(Image.open(ART / f'room-{name}.jpg').convert('RGB')).astype(float)
        if bare:
            top, low, soft = *bare, 70
            fade = np.linspace(1, 0, soft)[:, None, None]
            joint = img[top:top + soft] * fade + img[low:low + soft] * (1 - fade)
            img = np.concatenate([img[:top], joint, img[low + soft:]])
            floor -= low - top
        more = img[floor + 20:][::-1].copy()
        if bare:  # the corner of the room mustn't come back up
            more[:, :430] = more[:, 430:860][:, ::-1]
            low = img[-40:, :430]
            mix = np.linspace(0, 1, 40)[:, None, None]
            img[-40:, :430] = low * (1 - mix) + more[0, :430] * mix
        img = np.concatenate([img, more]).astype(np.uint8)
        out = Image.fromarray(img)
        print(name, 'floor from', (floor / out.height).__round__(3), out.size)
        out = out.resize((size, round(out.height * size / out.width)), Image.LANCZOS)
        save(out, f'room-{name}', 70)
    beam = Image.open(ART / 'room-tall.jpg').crop((0, 78, 1040, 210))
    save(beam.resize((1000, 91), Image.LANCZOS), 'grinda', 74)


def old_font():
    """Arhaic Romanesc, by Liviu / Zamolxis. It has the Romanian letters under
    their old codes, and no capital I or T of its own for them, although all
    its letters are capitals."""
    font = TTFont(ART / 'arhaic-romanesc.ttf')
    for table in font['cmap'].tables:
        if table.isUnicode():
            c = table.cmap
            for new, old in (('ș', 'ş'), ('Ș', 'Ş'), ('ț', 'ţ'), ('Ț', 'ţ'), ('Ţ', 'ţ'), ('Î', 'î'), ('’', "'"), ('–', '-')):
                c[ord(new)] = c[ord(old)]
    font.flavor = 'woff2'
    font.save(ROOT / 'fonts' / 'arhaic-romanesc.woff2')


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


# Outlines of the lid and the feet, at the size they're saved, so the room
# shows around them.
LID = [(104, 3), (895, 3), (996, 52), (998, 74), (978, 80), (982, 97), (976, 104), (24, 104), (18, 92), (20, 82), (2, 74), (2, 55)]
FEET = [(28, 0), (972, 0), (992, 29), (997, 32), (997, 127), (890, 128), (885, 110), (870, 91), (836, 85), (814, 63), (187, 62), (165, 85), (127, 91), (111, 110), (106, 128), (3, 127), (3, 32), (9, 28)]


def outlined(img, points, under=0):
    big = Image.new('L', (img.width * 4, img.height * 4), 0)
    pen = ImageDraw.Draw(big)
    if under:  # the shadow beneath
        pen.rectangle((440, 200, big.width - 440, big.height - 16), fill=under)
    pen.polygon([(x * 4, y * 4) for x, y in points], fill=255)
    img = img.convert('RGBA')
    img.putalpha(big.resize(img.size, Image.LANCZOS))
    return img


def laid(front, card, x, y, high, turn):
    """One of our own cards, laid where the sheet had one that couldn't be."""
    one = Image.open(OUT / 'cards' / f'{card}.webp').convert('RGBA')
    one = one.resize((round(high * one.width / one.height), high), Image.LANCZOS)
    corners = Image.new('L', (one.width * 4, one.height * 4), 0)
    ImageDraw.Draw(corners).rounded_rectangle((0, 0, one.width * 4 - 1, one.height * 4 - 1), one.width * .26, fill=255)
    one.putalpha(corners.resize(one.size, Image.LANCZOS))
    edge = Image.new('RGBA', (one.width + 6, one.height + 6), (0, 0, 0, 0))
    ImageDraw.Draw(edge).rounded_rectangle((0, 0, edge.width - 1, edge.height - 1), one.width * .08, fill=(34, 22, 13, 255))
    edge.alpha_composite(one, (3, 3))
    edge = edge.rotate(turn, Image.BICUBIC, expand=True)
    shade = Image.new('RGBA', edge.size, (10, 14, 16, 0))
    shade.putalpha(edge.getchannel('A').point(lambda a: a * .55))
    at = (round(x - edge.width / 2), round(y - edge.height / 2))
    soft = Image.new('RGBA', front.size, (0, 0, 0, 0))
    soft.paste(shade, (at[0] + 5, at[1] + 7))
    front.alpha_composite(soft.filter(ImageFilter.GaussianBlur(5)))
    front.alpha_composite(edge, at)


def drawers():
    found = cut_out('drawers', 100000)
    assert len(found) == 6, len(found)
    found.sort(key=lambda f: (round(f[0] / 600), f[1]))
    plate = found[0][2].resize((752, 620), Image.LANCZOS).crop((207, 446, 546, 516))
    for i, (_, _, front) in enumerate(found):
        front = front.resize((752, 620), Image.LANCZOS)
        if i == 1:  # it had ten hearts
            laid(front, 'rosu-7', 376, 262, 322, 0)
        if i == 4:  # and these had nothing on them; the corn goes back on top
            corn = front.crop((356, 298, 590, 430))
            laid(front, 'ghinda-as', 274, 284, 262, 12)
            laid(front, 'verde-as', 408, 268, 262, -8)
            pixels = np.array(corn).astype(int)
            gold = (pixels[:, :, 0] - pixels[:, :, 2] > 62) & (pixels[:, :, 0] > 120)
            gold = ndimage.binary_closing(gold, iterations=5)
            gold = ndimage.binary_fill_holes(ndimage.binary_opening(gold, iterations=3))
            pixels[:, :, 3] = ndimage.gaussian_filter(ndimage.binary_dilation(gold, iterations=2).astype(float), .8) * 255
            front.alpha_composite(Image.fromarray(pixels.astype(np.uint8), 'RGBA'), (356, 298))
        # The plate is made bigger, its corners as they were.
        wide, high, c = 590, 116, 30
        big = Image.new('RGBA', (wide, high))
        w, h = plate.size
        xs, ys = [(0, c, 0, c), (c, w - c, c, wide - c), (w - c, w, wide - c, wide)], [(0, c, 0, c), (c, h - c, c, high - c), (h - c, h, high - c, high)]
        for x0, x1, X0, X1 in xs:
            for y0, y1, Y0, Y1 in ys:
                big.paste(plate.crop((x0, y0, x1, y1)).resize((X1 - X0, Y1 - Y0), Image.LANCZOS), (X0, Y0))
        # What shows at its cut corners is the drawer, not the plate's own corner.
        seen = Image.new('L', (wide * 4, high * 4), 0)
        pen = ImageDraw.Draw(seen)
        pen.rectangle((0, 0, wide * 4, high * 4), fill=255)
        for X in (0, wide * 4):
            for Y in (0, high * 4):
                pen.ellipse((X - 68, Y - 68, X + 68, Y + 68), fill=0)
        seen = seen.resize((wide, high), Image.LANCZOS)
        around = Image.new('L', front.size, 0)
        around.paste(seen, ((752 - wide) // 2, 436))
        front.paste((30, 20, 12), (0, 0), around.filter(ImageFilter.MaxFilter(7)))
        front.paste(big, ((752 - wide) // 2, 436), seen)
        if i == 0:  # and one by itself, for the stool
            alone = big.convert('RGB')
            alone.putalpha(seen)
            save(alone.resize((393, 77), Image.LANCZOS), 'chest/placuta', 80)
        save(front.resize((500, 400), Image.LANCZOS), f'chest/sertar-{i + 1}', 80)


def chest():
    """The lid and the feet of the first chest, with the drawers of the second."""
    drawers()
    # Its paint, turned a little towards the blue of the drawers.
    img = Image.open(ART / 'chest.jpg').convert('RGB')
    paint = np.array(img).astype(float)
    blue = np.clip((paint[:, :, 1] - paint[:, :, 0] + 14) / 26, 0, 1)[:, :, None]
    img = Image.fromarray(np.clip(paint * (1 + blue * np.array([-.12, .2, .42])), 0, 255).astype(np.uint8))
    save(outlined(img.crop((108, 216, 1620, 373)).resize((1000, 104), Image.LANCZOS), LID), 'chest/capac', 76)
    save(outlined(img.crop((118, 1952, 1612, 2150)).resize((1000, 132), Image.LANCZOS), FEET, 175), 'chest/picioare', 76)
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


def fair():
    """The fair behind the paper, what's seen of it from the table, and its prize."""
    wide = Image.open(ART / 'fair-wide.jpg').convert('RGB')
    save(wide.resize((1920, 1080), Image.LANCZOS), 'targ/pe-lat', 66)
    save(Image.open(ART / 'fair-tall.jpg').convert('RGB').resize((1080, 1920), Image.LANCZOS), 'targ/in-picioare', 66)
    w, h = wide.size
    tall = round(w * 559 / 1200)
    save(wide.crop((0, round(.13 * h), w, round(.13 * h) + tall)).resize((1200, 559), Image.LANCZOS), 'targ/priveliste', 60)
    # The two acorns stand side by side on white.
    img = np.array(Image.open(ART / 'golden-acorn.jpg').convert('RGB'))
    paper, _ = ndimage.label(img.min(axis=2) > 238)
    edges = np.unique(np.concatenate([paper[0], paper[-1], paper[:, 0], paper[:, -1]]))
    outside = np.isin(paper, edges[edges > 0])
    alpha = ndimage.gaussian_filter((~ndimage.binary_dilation(outside, iterations=2)).astype(float), 1)
    clear = Image.fromarray(np.dstack([img, (alpha * 255).astype(np.uint8)]))
    half = clear.width // 2
    for name, x in (('ghinda-aur', 0), ('ghinda-aur-panglica', half)):
        one = clear.crop((x, 0, x + half, clear.height))
        one = one.crop(one.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())
        one.thumbnail((300, 400), Image.LANCZOS)
        save(one, f'targ/{name}', 86)
        if x == 0:
            one.thumbnail((120, 120), Image.LANCZOS)
            save(one, 'raboj/nunta', 82)  # the notch had this name when the fair was a wedding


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
    words(draw, (58, 208), 'Jocuri de cărți din Ardeal și Banat', 'alegreya-sans-*-700-normal', 33, (244, 224, 186))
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
    food()
    icons_drawn()
    wood_and_paper()
    room()
    old_font()
    chest()
    places()
    fair()
    icons()
