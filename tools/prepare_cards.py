"""Makes images/cards from the sheets in art/cards.

The sheets are lovely but not playable as they are: the number cards have the
wrong number of signs, the two halves differ and the names mix languages. So
the pictures keep their top half, turned round for the bottom one, and the
number cards are put together here from a single sign.

    python3 tools/prepare_cards.py      (needs pillow, opencv-python, numpy, fonttools, brotli)
"""
import io
from pathlib import Path

import cv2
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'images' / 'cards'
W, H = 500, 812          # working size
FRAME, RADIUS = 28, 26   # the thin line around the picture
SIZE = (320, 520)        # what the game loads
BIG = ROOT / 'images' / 'mari'  # the same at the working size, to be looked at closely
SUITS = ['ghinda', 'verde', 'rosu', 'duba']
PICTURES = {'2': 0, '3': 1, '4': 2, 'as': 3}  # columns of the second row

# Writing to take out, as parts of the card's width and height.
WORDS = {
    'ghinda-2': [(.07, .09, .18, .335), (.31, .38, .35, .42)],
    'ghinda-3': [(.07, .25, .168, .47)],
    'ghinda-as': [(.42, .045, .58, .105)],
    'verde-2': [(.07, .19, .16, .41)],
    'verde-3': [(.07, .22, .15, .475)],
    'verde-as': [(.42, .045, .58, .108)],
    'rosu-2': [(.08, .07, .2, .335)],
    'rosu-3': [(.075, .17, .152, .445)],
    'rosu-as': [(.4, .045, .605, .108)],
    'duba-2': [(.08, .07, .2, .335)],
    'duba-3': [(.075, .2, .168, .465)],
    'duba-as': [(.4, .05, .59, .118)],
}


def cells(sheet):
    """The eight cards on a sheet: warm paper on a grey ground."""
    b, _, r = cv2.split(sheet.astype(int))
    paper = ((r - b) > 14).astype(np.uint8)
    paper = cv2.morphologyEx(paper, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    count, _, stats, _ = cv2.connectedComponentsWithStats(paper)
    boxes = [stats[i][:4] for i in range(1, count) if stats[i][4] > 60000]
    assert len(boxes) == 8, len(boxes)
    boxes.sort(key=lambda b: (b[1] > sheet.shape[0] / 3, b[0]))
    return [sheet[y:y + h, x:x + w].copy() for x, y, w, h in boxes]


def paper_of(card):
    pixels = card[60:-60, 60:-60].reshape(-1, 3)
    light = pixels[pixels.sum(1) > 640]
    return np.median(light, axis=0)


def erase(card, spots):
    h, w = card.shape[:2]
    paper = paper_of(card)
    mask = np.zeros((h, w), np.uint8)
    for x0, y0, x1, y1 in spots:
        box = slice(int(y0 * h), int(y1 * h)), slice(int(x0 * w), int(x1 * w))
        off = np.abs(card[box].astype(int) - paper).sum(2) > 36
        mask[box] = off * 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
    return cv2.inpaint(card, mask, 4, cv2.INPAINT_TELEA)


def sign(card, spot=(.09, .045, .36, .27)):
    """One suit sign, cut out along its outline."""
    h, w = card.shape[:2]
    x0, y0, x1, y1 = spot
    part = card[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
    off = (np.abs(part.astype(int) - paper_of(card)).sum(2) > 70).astype(np.uint8)
    # Only what hangs together with the sign, so a beard or a sleeve stays out.
    count, labels, stats, _ = cv2.connectedComponentsWithStats(off)
    best = 1 + int(np.argmax(stats[1:, 4]))
    shape = (labels == best).astype(np.uint8)
    lines, _ = cv2.findContours(shape, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    solid = cv2.drawContours(np.zeros_like(shape), lines, -1, 255, -1)
    x, y, a, b, _ = stats[best]
    rgba = np.dstack([part[:, :, ::-1], cv2.GaussianBlur(solid, (3, 3), 0)])[y:y + b, x:x + a]
    return Image.fromarray(rgba, 'RGBA')


def inside(card):
    """The picture within the frame line, and where the middle line is."""
    h, w = card.shape[:2]
    dark = 255 - cv2.cvtColor(card, cv2.COLOR_BGR2GRAY).astype(float)
    span = dark[int(.12 * h):int(.45 * h)].mean(0)
    left = int(.035 * w) + int(np.argmax(span[int(.035 * w):int(.09 * w)]))
    right = int(.91 * w) + int(np.argmax(span[int(.91 * w):int(.965 * w)]))
    rows = dark[:, int(.3 * w):int(.7 * w)].mean(1)
    top = int(.02 * h) + int(np.argmax(rows[int(.02 * h):int(.055 * h)]))
    edge = dark[:, left + 4:left + 14].mean(1) + dark[:, right - 14:right - 4].mean(1)
    middle = int(.47 * h) + int(np.argmax(edge[int(.47 * h):int(.53 * h)]))
    return left + 4, right - 4, top + 4, middle


def blank(paper):
    """Old paper with the thin frame every card has."""
    rng = np.random.default_rng(7)
    grain = cv2.GaussianBlur(rng.normal(0, 5, (H, W)).astype(np.float32), (0, 0), 1.2)
    yy, xx = np.mgrid[0:H, 0:W]
    edge = np.minimum.reduce([xx, yy, W - 1 - xx, H - 1 - yy])
    age = np.clip(1 - edge / 24, 0, 1)[..., None]
    base = np.ones((H, W, 3)) * paper[::-1] + grain[..., None]
    base = base * (1 - age * .22) + np.array([226, 200, 150]) * age * .22
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')
    big = Image.new('L', (W * 3, H * 3), 0)
    ImageDraw.Draw(big).rounded_rectangle([FRAME * 3, FRAME * 3, (W - FRAME) * 3, (H - FRAME) * 3], RADIUS * 3, outline=230, width=7)
    img.paste((38, 30, 24), mask=big.resize((W, H), Image.LANCZOS))
    return img


def both_ways(img):
    """The top half, and the same again turned round."""
    top = img.crop((0, 0, W, H // 2))
    out = img.copy()
    out.paste(top.rotate(180), (0, H - H // 2))
    return out


def picture(card):
    left, right, top, middle = inside(card)
    paper = paper_of(card)
    img = blank(paper)
    part = Image.fromarray(card[top:middle, left:right, ::-1])
    box = FRAME + 4, FRAME + 4, W - FRAME - 4, H // 2
    part = part.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS)
    # Rounded where the frame is, and faded in so the paper has no seam.
    mask = Image.new('L', part.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([1, 1, part.width - 2, part.height + 60], RADIUS - 3, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    img.paste(part, box[:2], mask)
    img = both_ways(img)
    ImageDraw.Draw(img).line([(FRAME, H // 2), (W - FRAME, H // 2)], fill=(38, 30, 24), width=3)
    return img


def font(size):
    f = TTFont(ROOT / 'fonts' / 'abril-fatface-latin-400-normal.woff2')
    f.flavor = None
    data = io.BytesIO()
    f.save(data)
    data.seek(0)
    return ImageFont.truetype(data, size)


# Rows of the outer columns, and the signs in the middle column. A sign in the
# lower half stands on its head.
LAYOUT = {'7': (3, [.355]), '8': (3, [.355, .645]), '9': (4, [.5]), '10': (4, [.32, .68])}
NUMERALS = {'7': 'VII', '8': 'VIII', '9': 'IX', '10': 'X'}


def places(rank):
    rows, middle = LAYOUT[rank]
    ys = [.21 + i * (.58 / (rows - 1)) for i in range(rows)]
    return [(x, y) for y in ys for x in (.255, .745)] + [(.5, y) for y in middle]


def number(rank, one, paper):
    img = blank(paper)
    tall = {3: 150, 4: 128}[LAYOUT[rank][0]]
    scale = min(tall / one.height, tall * .8 / one.width)
    s = one.resize((round(one.width * scale), round(one.height * scale)), Image.LANCZOS)
    for x, y in places(rank):
        p = s.rotate(180) if y > .5 else s
        img.paste(p, (round(x * W - p.width / 2), round(y * H - p.height / 2)), p)
    f = font(62)
    label = Image.new('L', (200, 70), 0)
    ImageDraw.Draw(label).text((100, 35), NUMERALS[rank], font=f, fill=235, anchor='mm')
    img.paste((30, 24, 20), (W // 2 - 100, 40), label)
    img.paste((30, 24, 20), (W // 2 - 100, H - 110), label.rotate(180))
    return img


BACKS = {'florea': 'verso', 'vasile': 'verso-ardeal', 'patru': 'verso-banat', 'ileana': 'verso-maramures', 'hans': 'verso-sibiu', 'aron': 'verso-harghita'}


def back(sheet, who):
    if who == 'florea':  # the only one that came as a whole card
        b, _, r = cv2.split(sheet.astype(int))
        ys, xs = np.where((r - b) > 25)
        sheet = sheet[ys.min() + 6:ys.max() - 6, xs.min() + 6:xs.max() - 6]
    else:
        # Down to the drawn frame, with the same margin as on every card.
        dark = cv2.cvtColor(sheet, cv2.COLOR_BGR2GRAY) < 125
        h, w = dark.shape
        xs = np.where(dark[int(.3 * h):int(.7 * h)].mean(0) > .5)[0]
        ys = np.where(dark[:, int(.3 * w):int(.7 * w)].mean(1) > .5)[0]
        mx, my = (round((xs[-1] - xs[0]) * .055), round((ys[-1] - ys[0]) * .035))
        sheet = sheet[max(0, ys[0] - my):ys[-1] + my, max(0, xs[0] - mx):xs[-1] + mx]
    img = Image.fromarray(sheet[:, :, ::-1]).resize((W, H), Image.LANCZOS)
    if who == 'ileana':  # its upper half has a broken circle
        img = img.rotate(180)
    return both_ways(img)


def save(img, name, out=OUT, big=BIG):
    for folder in (out, big):
        folder.mkdir(parents=True, exist_ok=True)
    img.resize(SIZE, Image.LANCZOS).save(out / f'{name}.webp', quality=82, method=6)
    img.save(big / f'{name}.webp', quality=80, method=6)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for suit in SUITS:
        row = cells(cv2.imread(str(ROOT / 'art' / 'cards' / f'{suit}.jpg')))[4:]
        one = sign(row[PICTURES['4']])
        paper = paper_of(row[0])
        small = one.resize((round(one.width * 96 / one.height), 96), Image.LANCZOS)
        small.save(ROOT / 'images' / 'cards' / f'semn-{suit}.webp', quality=88, method=6)
        for rank, column in PICTURES.items():
            name = f'{suit}-{rank}'
            card = row[column]
            if name == 'verde-2':
                # Its sign belongs low, like every other doiar's: that's how it
                # is told from a treiar.
                card = erase(card, WORDS[name] + [(.1, .045, .335, .235)])
                h, w = card.shape[:2]
                leaf = one.resize((round(one.width * .148 * h / one.height), round(.148 * h)), Image.LANCZOS)
                img = Image.fromarray(card[:, :, ::-1])
                img.paste(leaf, (round(.078 * w), round(.232 * h)), leaf)
                card = np.array(img)[:, :, ::-1].copy()
            else:
                card = erase(card, WORDS.get(name, []))
            if name == 'duba-as':
                # The only ace with a sign missing on the right.
                h, w = card.shape[:2]
                bell = sign(card, (.09, .055, .36, .235)).transpose(Image.FLIP_LEFT_RIGHT)
                bell = bell.resize((round(bell.width * .86), round(bell.height * .86)), Image.LANCZOS)
                img = Image.fromarray(card[:, :, ::-1])
                img.paste(bell, (round(.89 * w) - bell.width, round(.062 * h)), bell)
                card = np.array(img)[:, :, ::-1].copy()
            save(picture(card), name)
        for rank in LAYOUT:
            assert len(places(rank)) == int(rank)
            save(number(rank, one, paper), f'{suit}-{rank}')
    # The backs, one for each place, made exactly the same both ways.
    for who, name in BACKS.items():
        save(back(cv2.imread(str(ROOT / 'art' / 'cards' / f'{name}.jpg')), who), f'verso-{who}')
    popa = cv2.imread(str(ROOT / 'art' / 'cards' / 'popa.jpg'))
    b, _, r = cv2.split(popa.astype(int))
    ys, xs = np.where((r - b) > 14)
    save(picture(popa[ys.min():ys.max(), xs.min():xs.max()]), 'popa')


if __name__ == '__main__':
    main()
