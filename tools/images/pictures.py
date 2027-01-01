"""Makes everything in images/ and icons/ except the cards, from art/."""
import io
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent.parent
ART, OUT, ICONS = ROOT / 'art', ROOT / 'images', ROOT / 'icons'
# The centre of each face and how much to show around it, on the 2048 px originals.
FACES = {'florea': (1030, 590), 'vasile': (1030, 560), 'ileana': (1010, 560), 'hans': (1010, 520), 'aron': (1030, 600)}
FACE = 1130


def save(img, name, quality=80):
    path = OUT / f'{name}.webp'
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, quality=quality, method=6)
    print(f'{name:28} {img.width}x{img.height} {path.stat().st_size // 1024} KB')


def off_magenta(name, solid=.12):
    """A sheet on flat magenta. What glass lets through goes with it; solid is
    how much magenta is still taken for paint."""
    img = np.array(Image.open(ART / f'{name}.jpg').convert('RGB')).astype(np.float32)
    behind = np.clip((np.minimum(img[:, :, 0], img[:, :, 2]) - img[:, :, 1]) / 235, 0, 1)
    behind = np.where(behind < solid, 0, behind)
    alpha = 1 - behind
    front = (img - behind[..., None] * np.array([255, 0, 255])) / np.maximum(alpha, .03)[..., None]
    alpha[alpha < .07] = 0
    # The rim keeps a little of the sheet's pink.
    rim = ndimage.binary_dilation(alpha < .98, iterations=2)
    pink = np.clip(np.minimum(front[:, :, 0], front[:, :, 2]) - front[:, :, 1], 0, None) * rim
    front[:, :, 0] -= pink
    front[:, :, 2] -= pink
    return np.dstack([np.clip(front, 0, 255), alpha * 255]).astype(np.uint8)


def each_on(pixels, count, row=500):
    """The separate things on it, row by row."""
    labels, _ = ndimage.label(ndimage.binary_dilation(pixels[:, :, 3] > 40, iterations=4))
    spots = sorted(ndimage.find_objects(labels), key=lambda s: -(s[0].stop - s[0].start) * (s[1].stop - s[1].start))[:count]
    out = []
    for spot in sorted(spots, key=lambda s: ((s[0].start + s[0].stop) // 2 // row, s[1].start)):
        one = pixels[spot].copy()
        mine = labels[spot]
        one[mine != np.bincount(mine[mine > 0]).argmax()] = 0
        out.append(Image.fromarray(one, 'RGBA'))
    return out


def as_big(img, size):
    return img.resize(size, Image.LANCZOS)


def sunburnt(img):
    """His skin came out paler and pinker than everybody else's. It's brought to
    what Florea, badea Vasile and Áron have on average, and the rest is left."""
    a = np.array(img).astype(np.float32)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    skin = np.clip((r - b - 26) / 22, 0, 1) * np.clip((96 - (r - g)) / 24, 0, 1) * np.clip((g - 48) / 40, 0, 1)
    skin = ndimage.gaussian_filter(skin, .8)[..., None]
    a[:, :, :3] = a[:, :, :3] * (1 - skin) + a[:, :, :3] * SUN * skin
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


SUN = np.array([.905, .86, .745])


def people():
    # uica Pătru has a sheet of his own, all five faces in a row.
    for face, one in zip(('normal', 'vesel', 'ingrijorat', 'banuitor', 'siret'), each_on(off_magenta('people/patru'), 5, 5000)):
        x = one.width // 2
        tile = Image.new('RGBA', (540, 540), (0, 0, 0, 0))
        tile.paste(one, (270 - x, 26))
        save(sunburnt(as_big(tile, (300, 300))), f'people/patru-{face}')
    for path in sorted((ART / 'people').glob('*.webp')):
        img = Image.open(path).convert('RGBA')
        x, y = FACES[path.stem.split('-')[0]]
        half = FACE // 2
        face = img.crop((x - half, max(0, y - half), x + half, max(0, y - half) + FACE))
        save(face.resize((300, 300), Image.LANCZOS), f'people/{path.stem}')


def tables():
    save(Image.open(ART / 'masa' / 'table-tall.jpg').resize((900, 1600), Image.LANCZOS), 'table-tall', 68)
    save(Image.open(ART / 'masa' / 'table-wide.jpg').resize((1920, 1080), Image.LANCZOS), 'table-wide', 66)
    save(Image.open(ART / 'masa' / 'table-wide.jpg'), 'table-wide-mare', 62)  # for screens over 2100 px
    whole = Image.open(ART / 'coperta' / 'cover-wide.jpg').convert('RGB').resize((520, 292), Image.LANCZOS)  # the sign of the whole screen
    corners = Image.new('L', whole.size, 0)
    ImageDraw.Draw(corners).rounded_rectangle((0, 0, 519, 291), 34, fill=255)
    whole.putalpha(corners)
    save(whole.resize((130, 73), Image.LANCZOS), 'setari/ecran', 82)


def cover():
    save(Image.open(ART / 'coperta' / 'cover-tall.jpg').resize((1180, 2098), Image.LANCZOS), 'cover-tall', 72)
    save(Image.open(ART / 'coperta' / 'cover-wide.jpg').resize((2100, 1181), Image.LANCZOS), 'cover-wide', 72)
    save(Image.open(ART / 'coperta' / 'cover-wide.jpg'), 'cover-wide-mare', 66)


KERNEL = (.22, .73, .43, 1)  # where one corn kernel lies by itself


def things():
    img = Image.open(ART / 'camera' / 'things.webp').convert('RGBA')
    alpha = np.array(img)[:, :, 3] > 40
    labels, count = ndimage.label(ndimage.binary_dilation(alpha, iterations=9))
    found = [s for s in ndimage.find_objects(labels) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 8000]
    assert len(found) == 6, len(found)
    found.sort(key=lambda s: (s[0].start > 460, s[1].start))
    for name, spot in zip(['boabe', '', '', '', 'tablita', 'raboj'], found):
        one = img.crop((spot[1].start, spot[0].start, spot[1].stop, spot[0].stop))
        if not name:  # the jug and the bottle are on newer sheets, and the lamp is seen from above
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
    img = Image.open(ART / 'camera' / 'things-2.webp').convert('RGBA')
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
    found = cut_out('masa/food', 20000, 9)
    assert len(found) == 12, len(found)
    found.sort(key=lambda f: (round(f[0] / 420), f[1]))
    # The onion isn't used, and the other empty ones are on sheets of their own.
    names = ['slanina', 'paine', '', 'rosii', 'branza', '', 'nuci', 'sare', '', '', '', 'lampa-sus']
    for name, (_, _, one) in zip(names, found):
        if not name:
            continue
        one.thumbnail((300, 300), Image.LANCZOS)
        save(one, f'table/{name}', 80)


def drinks():
    """How they look full, on the way, and with nothing left."""
    glass = off_magenta('masa/sticla-pahar', .02).astype(float)
    # What's seen through is grey, not the pink of the sheet.
    r, g, b, a = [glass[:, :, i] for i in range(4)]
    pink = np.clip((np.minimum(r, b) - g) / 14, 0, 1)[..., None]
    grey = (r * .3 + g * .59 + b * .11)[..., None] * np.array([1, .99, .95])
    glass[:, :, :3] = glass[:, :, :3] * (1 - pink) + grey * pink
    # A hole in the middle of something clear is still glass.
    bottle, no_bottle, shot, no_shot = each_on(np.clip(glass, 0, 255).astype(np.uint8), 4, 5000)
    for one, other, name, size in ((bottle, no_bottle, 'sticla', (160, 396)), (shot, no_shot, 'pahar', (150, 194))):
        save(as_big(one, size), 'things/sticla' if name == 'sticla' else 'things/pahar-plin', 84)
        save(as_big(other, size), f"things/{name}-{'goala' if name == 'sticla' else 'gol'}", 84)
    *_, above, drained = each_on(off_magenta('masa/cana'), 5, 5000)
    # On the chest it's seen from as low as the glass and the bowl.
    for one, name in zip(each_on(off_magenta('camera/cana-lada'), 3, 5000), ('cana', 'cana-1', 'cana-2')):
        save(as_big(lower(one), (300, 248)), f'things/{name}', 82)
    for one, name in ((above, 'ulcior'), (drained, 'ulcior-gol')):
        save(as_big(one, (320, round(320 * above.height / above.width))), f'table/{name}', 82)
    for sheet in ('tava', 'muraturi'):
        for i, one in enumerate(each_on(off_magenta(f'masa/{sheet}'), 4, 1000)):
            save(as_big(one, (360, 360) if sheet == 'tava' else (300, 300)), f"table/{sheet}{f'-{i}' if i else ''}", 82)


def lower(img, mouth=0.29, foot=0.1):
    """Something round as if seen from lower down: its mouth and its foot, the
    parts of its height that show how round it is, are pressed flatter."""
    a = np.array(img)
    at = np.linspace(0, 1, a.shape[0])
    scale = np.interp(at, [0, mouth * 0.8, mouth * 1.25, 1 - foot, 1], [0.56, 0.56, 1, 1, 0.6])
    rows = np.cumsum(scale)
    height = round(rows[-1])
    back = np.interp(np.arange(height), rows - rows[0], np.arange(a.shape[0]))
    low = np.floor(back).astype(int)
    part = (back - low)[:, None, None]
    return Image.fromarray((a[low] * (1 - part) + a[np.minimum(low + 1, a.shape[0] - 1)] * part).round().astype(np.uint8))


def marks():
    """What's left on the wood by an evening of cards. White lets the table
    through; what's solid stays so."""
    img = np.array(Image.open(ART / 'masa' / 'urme.jpg').convert('RGB')).astype(np.float32)
    img = np.clip(img / np.array([246, 247, 242]), 0, 1) * 255
    h, w = img.shape[:2]
    names = ('cerc', 'vin', 'balta', 'firimituri', 'coji', 'varsat')
    for i, name in enumerate(names):
        y0, x0 = i // 2 * h // 3, i % 2 * w // 2
        one = img[y0:y0 + h // 3, x0:x0 + w // 2]
        dark = 1 - one.min(-1) / 255
        alpha = np.clip((dark - .02) * 1.15, 0, 1)
        front = 255 - (255 - one) / np.maximum(alpha, .04)[..., None]
        if name in ('firimituri', 'coji', 'varsat'):  # inside its ink line it's solid
            ink = ndimage.binary_closing(one.max(-1) < 120, iterations=3)
            whole = ndimage.binary_erosion(ndimage.binary_fill_holes(ink), iterations=2)
            solid = ndimage.gaussian_filter(whole.astype(float), 1)[..., None]
            see = .5 if name == 'varsat' else 1
            front = front * (1 - solid) + one * solid
            alpha = alpha * (1 - solid[..., 0]) + np.maximum(alpha, see) * solid[..., 0]
        out = Image.fromarray(np.dstack([np.clip(front, 0, 255), alpha * 255]).astype(np.uint8), 'RGBA')
        out = out.crop(out.getchannel('A').point(lambda a: 255 * (a > 30)).getbbox())
        out.thumbnail((260, 260), Image.LANCZOS)
        save(out, 'table/varsat' if name == 'varsat' else f'table/urma-{name}', 80)


def fans():
    """The hand each of them holds their cards in."""
    for who, one in zip(FACES_ON_SHEET, each_on(off_magenta('masa/maini-evantai'), 6, 740)):
        save(as_big(one, (round(260 * one.width / one.height), 260)), f'maini/tine-{who}', 82)


FACES_ON_SHEET = ('florea', 'vasile', 'patru', 'ileana', 'hans', 'aron')


def icons_drawn():
    found = cut_out('semne/icons', 40000)
    assert len(found) == 9, len(found)
    found.sort(key=lambda f: (f[0] // 480, f[1]))
    names = ['harta', 'raboj', 'carte', 'cheie', 'usa', 'carti', 'clepsidra', 'talanga', 'noroc']
    for name, (_, _, one) in zip(names, found):
        one.thumbnail((132, 132), Image.LANCZOS)
        save(one, f'icons/{name}', 84)


def wood_and_paper():
    found = cut_out('semne/wood', 100000)
    assert len(found) == 4, len(found)
    found.sort(key=lambda f: (f[0] // 700, f[1]))
    planks = dict(zip(['stejar', 'rosu', 'nuc'], [one for _, _, one in found]))
    for name, one in planks.items():
        # Without the carving too, for buttons too small for it.
        w, h = one.size
        plain = Image.new('RGBA', (w - 2 * 150, h))
        plain.paste(one.crop((0, 0, 26, h)), (0, 0))
        plain.paste(one.crop((176, 0, w - 176, h)), (26, 0))
        plain.paste(one.crop((w - 26, 0, w, h)), (plain.width - 26, 0))
        plain.thumbnail((300, 300), Image.LANCZOS)
        save(plain, f'wood/{name}-simplu', 82)
        one.thumbnail((440, 440), Image.LANCZOS)
        save(one, f'wood/{name}', 82)
    (_, _, sheet), = cut_out('semne/paper', 1000000)
    sheet.thumbnail((900, 1000), Image.LANCZOS)
    save(sheet, 'hartie', 80)


def room():
    """The wall behind the chest. The floor goes on further down, so there's
    room for the menu on it, and the wide one loses some of its bare wall."""
    for name, floor, size, bare in (('tall', 2285, 1000, None), ('wide', 1318, 1900, (880, 1100))):
        img = np.array(Image.open(ART / 'camera' / f'room-{name}.jpg').convert('RGB')).astype(float)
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
    beam = Image.open(ART / 'camera' / 'room-tall.jpg').crop((0, 78, 1040, 210))
    save(beam.resize((1000, 91), Image.LANCZOS), 'grinda', 74)


def old_font():
    """Arhaic Romanesc, by Liviu / Zamolxis. It has the Romanian letters under
    their old codes, and no capital I or T of its own for them, although all
    its letters are capitals."""
    font = TTFont(ART / 'font' / 'arhaic-romanesc.ttf')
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


def lifted(front):
    """What was painted in the middle of one of the old blue drawers."""
    a = np.array(front.convert('RGB')).astype(float)
    mine = a[:, :, 2] <= a[:, :, 0] + 10
    middle = np.zeros_like(mine)
    middle[92:432, 166:592] = True
    mine = ndimage.binary_opening(mine & middle, iterations=4)
    labels, count = ndimage.label(mine)
    mine = labels == 1 + int(np.argmax(ndimage.sum(mine, labels, range(1, count + 1))))
    mine = ndimage.binary_fill_holes(ndimage.binary_closing(np.pad(mine, 20), iterations=4)[20:-20, 20:-20])
    return Image.fromarray(np.dstack([a, ndimage.gaussian_filter(mine.astype(float), .8) * 255]).astype(np.uint8), 'RGBA')


def shaded(front, one, at=(0, 0)):
    """Laid on the wood, with its shadow."""
    whole = Image.new('RGBA', front.size)
    whole.paste(one, at)
    dark = Image.new('RGBA', front.size, (24, 12, 4, 0))
    dark.putalpha(whole.getchannel('A').point(lambda a: a * .55))
    soft = Image.new('RGBA', front.size)
    soft.paste(dark, (5, 7))
    front.alpha_composite(soft.filter(ImageFilter.GaussianBlur(5)))
    front.alpha_composite(whole)


# The drawers on the sheet with the chest: from the left, from the top.
ACROSS, DOWN = ((219, 837), (890, 1508)), ((421, 891), (945, 1418), (1472, 1945))


def drawers(sheet):
    old = cut_out('camera/drawers', 100000)
    assert len(old) == 6, len(old)
    old.sort(key=lambda f: (round(f[0] / 600), f[1]))
    old = [front.resize((752, 620), Image.LANCZOS) for _, _, front in old]
    plate = np.array(each_on(off_magenta('camera/placuta'), 1)[0])
    h, w = plate.shape[:2]
    for x in (round(w * .044), round(w * .956)):  # its nails would stand among the letters
        r = round(w * .019)
        y0, y1 = h // 2 - r, h // 2 + r
        hole = np.mgrid[y0:y1, x - r:x + r]
        soft = np.clip((r - np.hypot(hole[0] - h // 2, hole[1] - x)) / 6, 0, 1)[..., None]
        plate[y0:y1, x - r:x + r] = plate[y0:y1, x - r:x + r] * (1 - soft) + plate[y0 + 2 * r:y1 + 2 * r, x - r:x + r] * soft
    plate = Image.fromarray(plate, 'RGBA')
    save(plate.resize((393, 85), Image.LANCZOS), 'chest/placuta', 80)  # one by itself, for the stool
    def bare(i):
        (x0, x1), (y0, y1) = ACROSS[i % 2], DOWN[i // 2]
        return sheet.crop((x0, y0, x1, y1)).resize((752, 620), Image.LANCZOS).convert('RGBA')

    def alone(i, what, name):
        """The same drawer for where it's small: its picture in the middle, larger,
        and no plate, since the name is written under it."""
        what = what.crop(what.getchannel('A').point(lambda a: 255 if a > 150 else 0).getbbox())
        size = min(400 / what.width, 440 / what.height)
        what = what.resize((round(what.width * size), round(what.height * size)), Image.LANCZOS)
        front = bare(i)
        shaded(front, what, ((752 - what.width) // 2, (620 - what.height) // 2))
        save(front.resize((320, 256), Image.LANCZOS), f'chest/joc-{name}', 80)

    for i in range(6):
        what = Image.new('RGBA', (752, 620))
        if i in (0, 3):
            shaded(what, lifted(old[i]), (0, -8) if i == 0 else (0, -14))
        if i in (2, 5):
            someone = [one for one in each_on(off_magenta('camera/sertare-oameni'), 3, 5000) if one.width > 300][0 if i == 2 else 1]
            high = 262 if i == 2 else 320
            someone = someone.resize((round(high * someone.width / someone.height), high), Image.LANCZOS)
            shaded(what, someone, ((752 - someone.width) // 2, 436 - high))
        if i == 1:
            laid(what, 'rosu-7', 376, 254, 322, 0)
        if i == 4:
            laid(what, 'ghinda-as', 290, 270, 262, 12)
            laid(what, 'verde-as', 424, 254, 262, -8)
            pixels = np.array(old[4].crop((356, 298, 590, 430))).astype(int)
            gold = (pixels[:, :, 0] - pixels[:, :, 2] > 62) & (pixels[:, :, 0] > 120)
            gold = ndimage.binary_closing(gold, iterations=5)
            gold = ndimage.binary_fill_holes(ndimage.binary_opening(gold, iterations=3))
            pixels[:, :, 3] = ndimage.gaussian_filter(ndimage.binary_dilation(gold, iterations=2).astype(float), .8) * 255
            what.alpha_composite(Image.fromarray(pixels.astype(np.uint8), 'RGBA'), (330, 298))
        front = bare(i)
        front.alpha_composite(what)
        # As wide as the wood inside the carving: it covers the two lower rosettes.
        big = plate.resize((650, 132), Image.LANCZOS)
        shaded(front, big, ((752 - 650) // 2, 427))
        save(front.resize((500, 400), Image.LANCZOS), f'chest/sertar-{i + 1}', 80)
        alone(i, what, i + 1)
    what = Image.new('RGBA', (752, 620))
    laid(what, 'verso-florea', 276, 316, 330, 16)
    laid(what, 'verso-florea', 476, 316, 330, -16)
    laid(what, 'popa', 376, 300, 360, 0)
    alone(1, what, 'popa')


def chest():
    """Plain carved wood, all from one sheet. What's on the drawers is laid on
    them here."""
    drawers(Image.open(ART / 'camera' / 'dulap.jpg').convert('RGB'))
    whole = Image.fromarray(off_magenta('camera/dulap'), 'RGBA')
    save(whole.crop((106, 218, 1622, 371)).resize((1000, 104), Image.LANCZOS), 'chest/capac', 80)
    feet = whole.crop((118, 1962, 1612, 2150)).resize((1000, 132), Image.LANCZOS)
    under = Image.new('RGBA', feet.size)
    ImageDraw.Draw(under).rectangle((120, 40, 880, 126), fill=(20, 12, 6, 175))
    under.alpha_composite(feet)
    save(under, 'chest/picioare', 80)
    save(Image.open(ART / 'camera' / 'dulap.jpg').convert('RGB').crop((240, 899, 840, 935)), 'chest/lemn', 70)


def title_plate():
    """The plate with the acorn and its towel, beside the title. It's cut out of
    the wooden wall by being pale: what's inside its outline comes along."""
    one = Image.open(ART / 'coperta' / 'title-plate.jpg').convert('RGB')
    pale = ndimage.binary_closing(np.array(one).min(-1) > 112, iterations=9)
    names, _ = ndimage.label(pale)
    pale = names == np.bincount(names.ravel())[1:].argmax() + 1
    names, count = ndimage.label(ndimage.binary_fill_holes(pale) & ~pale)
    for i, (y, x) in enumerate(ndimage.center_of_mass(names > 0, names, range(1, count + 1)), 1):
        # The wall is seen between the knot and the plate.
        if not (900 < x < 1150 and y < 420):
            pale |= names == i
    # The dark outline, and no steps where the embroidery reaches the edge.
    whole = ndimage.binary_dilation(ndimage.binary_opening(pale, iterations=5), iterations=8)
    alpha = np.clip(ndimage.gaussian_filter(whole.astype(float), 7) * 6 - 2.5, 0, 1) * 255
    one.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    one = one.crop(one.getbbox())
    one.thumbnail((460, 460), Image.LANCZOS)
    save(one, 'ghinda', 86)


def painted_plate():
    """The plate and towel from the game's sign, for the country to be painted
    on: no acorn, a wider bottom, and the three colours around it and in the cloth."""
    img = np.array(Image.open(OUT / 'ghinda.webp').convert('RGBA')).astype(float)
    y, x = np.mgrid[:img.shape[0], :img.shape[1]]
    cx, cy, rim, well = 206.5, 229.5, 159, 121
    far = np.hypot(x - cx, y - cy)
    # The bottom without the acorn: its own glaze, spread inwards.
    glaze = (far < well - 3) & (img[:, :, :3].min(2) > 188)
    glaze = ndimage.binary_erosion(glaze, iterations=3)
    around = [ndimage.gaussian_filter(np.where(glaze, img[:, :, c], 0), 26) for c in range(3)]
    share = np.maximum(ndimage.gaussian_filter(glaze.astype(float), 26), 1e-4)
    clean = np.dstack([one / share for one in around])
    stem = ndimage.binary_dilation((far < well + 4) & (np.abs(x - cx) < 34) & (y > cy) & (img[:, :, :3].min(2) < 176), iterations=4)
    inside = np.maximum(np.clip((well - 5 - far) / 5, 0, 1), ndimage.gaussian_filter(stem.astype(float), 1.5))[..., None]
    whole = img.copy()
    whole[:, :, :3] = clean * inside + img[:, :, :3] * (1 - inside)
    # Three threads, along the edge of what's sewn on each end.
    out = img.copy()
    for n, thread in enumerate(((44, 84, 150), (242, 196, 48), (192, 44, 40))):
        for side in (x, 2 * cx - x):
            line = 317 + n * 7 + .25 * (side - 12)
            on = np.clip(line + 3.5 - y + .5, 0, 1) * np.clip(y - line + 3.5 + .5, 0, 1) * (side < 170) * (img[:, :, :3].min(2) > 110)
            tint = img[:, :, :3] / 240 * np.array(thread)
            out[:, :, :3] = out[:, :, :3] * (1 - on[..., None]) + tint * on[..., None]
    # The plate itself, larger than on the sign, with a narrower rim.
    new_rim, new_well = 178, 146
    back = np.interp(far, [0, new_well, new_rim], [0, well, rim])
    way = back / np.maximum(far, .01)
    at = [cy + (y - cy) * way, cx + (x - cx) * way]
    dish = np.dstack([ndimage.map_coordinates(whole[:, :, c], at, order=1) for c in range(3)])
    # Around it, three rings instead of the dots, painted by hand: the brush
    # wavers, and lays the colour thicker here and thinner there.
    turn = np.arctan2(y - cy, x - cx)
    waver = far + .5 * np.sin(turn * 7 + 1) + .4 * np.sin(turn * 17)
    grain = ndimage.gaussian_filter(np.random.default_rng(4).standard_normal(far.shape), 1.6)
    paint = 1 + .055 * np.sin(turn * 5 + far * .1) + .05 * np.sin(turn * 23 + far * .6) + .16 * grain
    light = 1.06 - .16 * np.clip((x - cx + y - cy) / (2 * rim), -1, 1)
    for low, colour in ((165.5, (48, 82, 134)), (156.5, (230, 184, 62)), (147.5, (176, 48, 40))):
        ring = np.clip(waver - low, 0, 1) * np.clip(low + 8.2 - waver, 0, 1)
        ring = ring[..., None] * .96
        dish = dish * (1 - ring) + np.clip(np.array(colour) * (paint * light)[..., None], 0, 255) * ring
    shade = 1 - .4 * np.clip(1 - (np.hypot(x - cx, y - cy - 5) - new_rim) / 12, 0, 1)
    out[:, :, :3] *= shade[..., None]
    on = np.clip(new_rim - far, 0, 1)[..., None]
    out[:, :, :3] = dish * on + out[:, :, :3] * (1 - on)
    out[:, :, 3] = np.maximum(out[:, :, 3], on[..., 0] * 255)
    save(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA'), 'harta/blid', 86)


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
    wide = Image.open(ART / 'targ' / 'fair-wide.jpg').convert('RGB')
    save(wide.resize((1920, 1080), Image.LANCZOS), 'targ/pe-lat', 66)
    save(Image.open(ART / 'targ' / 'fair-tall.jpg').convert('RGB').resize((1080, 1920), Image.LANCZOS), 'targ/in-picioare', 66)
    w, h = wide.size
    tall = round(w * 559 / 1200)
    save(wide.crop((0, round(.13 * h), w, round(.13 * h) + tall)).resize((1200, 559), Image.LANCZOS), 'targ/priveliste', 60)
    # The two acorns stand side by side on white.
    img = np.array(Image.open(ART / 'targ' / 'golden-acorn.jpg').convert('RGB'))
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


PLATE, MIDDLE = 631, 455  # how far the plate goes from its centre, and its white part


def plate(radius, size):
    """The painted plate the game starts with, cut out of its cloth."""
    at = 1024
    whole = Image.open(ART / 'coperta' / 'title-plate.jpg').convert('RGB').crop((at - radius, at - radius, at + radius, at + radius)).resize((size, size), Image.LANCZOS)
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((2, 2, size * 4 - 3, size * 4 - 3), fill=255)
    whole.putalpha(mask.resize((size, size), Image.LANCZOS))
    return whole


def icons():
    """A new picture needs a new name: Chrome only offers it to those who have the
    game installed if the address in the manifest is another."""
    ICONS.mkdir(exist_ok=True)
    # Of the app: on cream, with room around, since phones cut the corners off.
    for size, part in ((180, .86), (192, .78), (512, .78)):
        n = 1024
        icon = Image.new('RGBA', (n, n), '#f4e6cb')
        d = round(n * part)
        edge = (n - d) // 2
        shade = Image.new('RGBA', (n, n), (70, 40, 15, 0))
        ImageDraw.Draw(shade).ellipse((edge, edge + 14, edge + d, edge + d + 14), fill=(70, 40, 15, 150))
        icon.alpha_composite(shade.filter(ImageFilter.GaussianBlur(14)))
        icon.alpha_composite(plate(PLATE, d), (edge, edge))
        icon.convert('RGB').resize((size, size), Image.LANCZOS).quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(ICONS / f'blid-{size}.png', optimize=True)
    # Of the tab: a larger acorn and a thinner rim, or it couldn't be made out.
    n = 1024
    tab = plate(PLATE, n)
    d = round(n * .84)
    tab.alpha_composite(plate(MIDDLE, d), ((n - d) // 2, (n - d) // 2))
    for size in (32, 96):
        tab.resize((size, size), Image.LANCZOS).save(ICONS / f'tab-{size}.png', optimize=True)


def rope():
    """The twisted string of the scrollbar, one wave of it: it goes on into itself.
    And the knot at its ends. Drawn four times as large, then made smaller."""
    import math
    k, wide, wave, bend = 12, 16, 120, 2.4  # wave and bend are in js/ui/rope.js too
    strand = 4
    img = Image.new('RGBA', (wide * k, (wave + 40) * k), (0, 0, 0, 0))

    def bead(at, x, y, long, thick, tilt):
        for part, colour, move in ((1, '#5e4021', 0), (.8, '#b08a50', 0), (.5, '#d8bb80', -.5), (.2, '#f0dcae', -.85)):
            n = 14 * k
            one = Image.new('RGBA', (n, n), (0, 0, 0, 0))
            a, b = long * k / 2 * (part + .12 * (part < 1)), thick * k / 2 * part
            ImageDraw.Draw(one).ellipse((n / 2 - a, n / 2 - b + move * k * .5, n / 2 + a, n / 2 + b + move * k * .5), fill=colour)
            one = one.rotate(tilt, Image.BICUBIC)
            at.alpha_composite(one, (round(x * k - n / 2), round(y * k - n / 2)))

    for n in range((wave + 24) // strand):
        y = n * strand + 8
        turn = 2 * math.pi * (y - 20) / wave
        x = wide / 2 + bend * math.sin(turn)
        lean = math.degrees(math.atan(bend * 2 * math.pi / wave * math.cos(turn)))
        bead(img, x, y, 8.6, 4.9, 33 + lean)
    tile = img.crop((0, 20 * k, wide * k, (20 + wave) * k)).resize((wide * 4, wave * 4), Image.LANCZOS)
    tile.save(ROOT / 'images/setari/sfoara.webp', quality=88, method=6)
    knot = Image.new('RGBA', (wide * k, 14 * k), (0, 0, 0, 0))
    for x, y, long, thick, tilt in ((8, 9, 11, 7, -24), (8, 5.4, 10.5, 6, 26), (8, 7.4, 12, 4.6, 4)):
        bead(knot, x, y, long, thick, tilt)
    knot.resize((wide * 4, 14 * 4), Image.LANCZOS).save(ROOT / 'images/setari/nod.webp', quality=88, method=6)


def main():
    people()
    tables()
    things()
    more_things()
    hats()
    food()
    drinks()
    marks()
    fans()
    icons_drawn()
    wood_and_paper()
    room()
    old_font()
    chest()
    title_plate()
    painted_plate()
    places()
    fair()
    cover()
    icons()
    rope()


if __name__ == '__main__':
    main()
