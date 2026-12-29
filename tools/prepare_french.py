"""Makes images/franceze, the French-suited pack, from the sheets in
art/franceze: three half figures for each suit, and the four signs. The frame,
the letters, the numbers and the aces are put together here, on the same paper
as the other pack. A card keeps the name it has there: a king is a pătrar.

    python3 tools/prepare_french.py      (needs what prepare_cards.py needs, and scipy)
"""
import numpy as np
from PIL import Image, ImageDraw

from prepare_cards import FRAME, H, LAYOUT, ROOT, W, blank, both_ways, font, places, save
from prepare_pictures import each_on, off_magenta

OUT, BIG = ROOT / 'images' / 'franceze', ROOT / 'images' / 'mari-franceze'
SUITS = {'ghinda': 'trefla', 'verde': 'pica', 'rosu': 'cupa', 'duba': 'caro'}
MIRRORED = {'ghinda', 'rosu'}  # the same faces look the other way in two of the suits
FIGURES = ['4', '3', '2']  # as they stand on a sheet
LETTERS = {'as': 'A', '4': 'K', '3': 'Q', '2': 'J'}
PAPER = np.array([214, 238, 250.])  # blue, green, red
INK = {'ghinda': (30, 26, 24), 'verde': (30, 26, 24), 'rosu': (176, 40, 28), 'duba': (176, 40, 28)}


def fit(img, wide, high):
    scale = min(wide / img.width, high / img.height)
    return img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)


def put(img, one, x, y):
    img.paste(one, (round(x - one.width / 2), round(y - one.height / 2)), one)


def corner(img, suit, rank, sign):
    label = LETTERS.get(rank, rank)
    layer = Image.new('L', (W, H), 0)
    ImageDraw.Draw(layer).text((74, 76), label, font=font(50 if rank == '10' else 62), fill=245, anchor='mm')
    img.paste(INK[suit], mask=layer)
    put(img, fit(sign, 48, 52), 74, 140)


def main():
    signs = dict(zip(SUITS, each_on(off_magenta('franceze/semne', .3), 4, 5000)))
    for suit, sheet in SUITS.items():
        sign = signs[suit]
        fit(sign, 200, 96).save(OUT / f'semn-{suit}.webp', quality=88, method=6)
        for rank, one in zip(FIGURES, each_on(off_magenta(f'franceze/{sheet}', .3), 3, 5000)):
            img = blank(PAPER)
            if suit in MIRRORED:
                one = one.transpose(Image.FLIP_LEFT_RIGHT)
            one = fit(one, 330, 356)
            img.paste(one, (W - FRAME - 14 - max(one.width, 300) // 2 - one.width // 2, H // 2 - one.height), one)
            corner(img, suit, rank, sign)
            img = both_ways(img)
            ImageDraw.Draw(img).line([(FRAME, H // 2), (W - FRAME, H // 2)], fill=(38, 30, 24), width=3)
            save(img, f'{suit}-{rank}', OUT, BIG)
        for rank in LAYOUT:
            img = blank(PAPER)
            pip = fit(sign, 104, 116 if LAYOUT[rank][0] == 3 else 104)
            for x, y in places(rank):
                put(img, pip.rotate(180) if y > .5 else pip, (.5 + (x - .5) * .72) * W, y * H)
            corner(img, suit, rank, sign)
            # The nine has a sign in the very middle, so only the corner is turned.
            low = img.crop((FRAME, FRAME + 4, 116, 178)).rotate(180)
            img.paste(low, (W - 116, H - 178))
            save(img, f'{suit}-{rank}', OUT, BIG)
        img = blank(PAPER)
        vine = fit(Image.open(ROOT / 'images' / 'harta' / 'ornament.webp').convert('RGBA'), 270, 90)
        put(img, vine, W / 2, H * .25)
        corner(img, suit, 'as', sign)
        img = both_ways(img)
        put(img, fit(sign, 220, 240), W / 2, H / 2)
        save(img, f'{suit}-as', OUT, BIG)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    main()
