"""Makes the things that can be used up or that turn up by surprise, from the
pictures that prepare_pictures.py has made: food that's eaten bit by bit, an
empty bottle, a cat with one eye open. The rest is cut out of its sheets.

    python3 tools/prepare_props.py      (needs pillow, numpy, scipy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps
from scipy import ndimage

from prepare_pictures import ART, OUT, save

rng = np.random.default_rng(1886)
INK = (42, 28, 16)


def load(name):
    return np.array(Image.open(OUT / f'{name}.webp').convert('RGBA')).astype(float)


def keep(pixels, name, quality=82):
    # Without the specks that are left where something was taken away.
    names, count = ndimage.label(pixels[:, :, 3] > 40)
    if count > 1:
        sizes = np.bincount(names.ravel())
        for i in range(1, count + 1):
            if sizes[i] < 160:
                pixels[ndimage.binary_dilation(names == i, iterations=2)] = 0
    save(Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8), 'RGBA'), name, quality)


def shape(size, polygons=(), circles=(), grow=3):
    img = Image.new('L', (size[1], size[0]))
    d = ImageDraw.Draw(img)
    for p in polygons:
        d.polygon(p, fill=255)
    for x, y, r in circles:
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    mask = np.array(img) > 0
    return ndimage.binary_dilation(mask, iterations=grow) if grow else mask


def refill_plate(img, gone, covered, centre, radius):
    """What a round plate looks like under the food: the same distance from the
    middle, somewhere it can be seen. Outside the plate there's nothing."""
    h, w = gone.shape
    y, x = np.mgrid[:h, :w]
    r = np.hypot(x - centre[0], y - centre[1])
    out = img.copy()
    bare = ~covered & (img[:, :, 3] > 250)
    for ring in range(int(radius) + 1):
        here = (r >= ring - .5) & (r < ring + .5)
        want = here & gone
        if not want.any():
            continue
        wide = 1
        while True:
            have = (np.abs(r - ring) <= wide) & bare
            if have.sum() > 12 or wide > radius:
                break
            wide += 2
        colours = img[have][:, :3]
        out[want, :3] = np.median(colours, 0)
    out[gone & (r > radius)] = 0
    inside = gone & (r <= radius)
    out[inside, 3] = 255
    smooth = np.stack([ndimage.gaussian_filter(out[:, :, c], 1.6) for c in range(3)], -1)
    grain = ndimage.gaussian_filter(rng.standard_normal((h, w)), .8) * 11
    core = ndimage.binary_erosion(inside, iterations=1)
    out[core, :3] = smooth[core] + grain[core, None]
    return out


def refill_wood(img, gone, covered, angle):
    """Along the grain of a board."""
    turned = [np.array(Image.fromarray(a.astype(np.uint8)).rotate(angle, Image.BICUBIC if a.ndim == 3 else Image.NEAREST, expand=True)) for a in (img, gone * 255, covered * 255)]
    pic, hole, cover = turned[0].astype(float), turned[1] > 0, turned[2] > 0
    good = ~cover & (pic[:, :, 3] > 250) & (pic[:, :, 0] > 130) & (pic[:, :, 0] - pic[:, :, 2] > 45)
    good = ndimage.binary_erosion(good, iterations=3)
    last = np.array([196, 150, 98.])
    for row in range(pic.shape[0]):
        if not hole[row].any():
            continue
        if good[row].sum() > 8:
            last = np.median(pic[row][good[row]][:, :3], 0)
        pic[row][hole[row], :3] = last
        pic[row][hole[row], 3] = 255
    grain = ndimage.gaussian_filter(rng.standard_normal(hole.shape), (.6, 9)) * 40
    pic[hole, :3] += grain[hole, None]
    back = np.array(Image.fromarray(np.clip(pic, 0, 255).astype(np.uint8), 'RGBA').rotate(-angle, Image.BICUBIC, expand=True)).astype(float)
    top, left = (back.shape[0] - img.shape[0]) // 2, (back.shape[1] - img.shape[1]) // 2
    back = back[top:top + img.shape[0], left:left + img.shape[1]]
    out = img.copy()
    out[gone] = back[gone]
    return out


def bitten(img, bites):
    """Rounds taken out of the edge, with the ink line every picture has."""
    out = img.copy()
    mask = shape(img.shape[:2], circles=bites, grow=0)
    line = ndimage.binary_dilation(mask, iterations=2) & ~mask & (img[:, :, 3] > 120)
    crumb = ndimage.binary_dilation(mask, iterations=7) & ~mask & (img[:, :, 3] > 120)
    out[crumb, :3] = out[crumb, :3] * .72 + 255 * .24
    out[line, :3] = np.array(INK) + 20
    out[mask] = 0
    return out


def food():
    img = load('table/branza')
    size = img.shape[:2]
    small = shape(size, [[(34, 148), (60, 126), (130, 155), (145, 146), (166, 132), (192, 136), (182, 190), (150, 206), (142, 246), (110, 250), (68, 230), (45, 212)]])
    big = shape(size, [[(53, 72), (118, 31), (196, 72), (192, 121), (136, 168), (100, 152), (56, 130)]])
    onion = shape(size, [[(212, 6), (298, 60), (222, 196), (212, 250), (140, 268), (132, 236), (180, 180)]])
    food_on = small | big | onion
    for i, gone in enumerate((small, small | big, food_on)):
        keep(refill_plate(img, gone, food_on, (146, 145), 138), f'table/branza-{i + 1}')

    img = load('table/nuci')
    prunes = shape(size := img.shape[:2], [[(192, 116), (250, 112), (256, 200), (224, 214), (218, 250), (165, 248), (158, 214), (150, 186), (184, 160)]])
    halves = shape(size, [[(44, 122), (108, 116), (118, 128), (146, 102), (188, 104), (192, 134), (176, 178), (164, 212), (160, 248), (95, 246), (92, 200), (46, 196)]])
    whole = shape(size, circles=[(112, 92, 38), (186, 88, 38)])
    halves &= ~whole
    prunes &= ~whole & ~shape(size, [[(44, 122), (108, 116), (118, 128), (146, 102), (184, 108), (186, 134), (166, 166), (152, 178), (156, 214), (156, 244), (95, 246), (92, 200), (46, 196)]], grow=0)
    food_on = prunes | halves | whole
    for i, gone in enumerate((prunes, prunes | halves, food_on)):
        keep(refill_plate(img, gone, food_on, (150, 150), 142), f'table/nuci-{i + 1}')

    img = load('table/muraturi')
    y, x = np.mgrid[:img.shape[0], :img.shape[1]]
    bowl = np.hypot(x - 149, y - 150)
    size = img.shape[:2]
    slices = shape(size, circles=[(118, 84, 37), (136, 122, 34), (75, 147, 35), (103, 212, 38)], grow=2)
    small = shape(size, [[(140, 56), (180, 50), (240, 88), (244, 118), (222, 126), (150, 92)], [(128, 190), (165, 122), (196, 120), (198, 144), (166, 206), (136, 214)]], grow=4)
    everything = (bowl < 117)
    # The brine is what's darkest between the cucumbers.
    base = np.array([112, 104, 42.])
    ring = np.clip((117 - bowl) / 26, 0, 1)[..., None]
    brine = base * (.55 + .45 * ring) + (ndimage.gaussian_filter(rng.standard_normal(size), 7) * 150)[..., None]
    shine = np.exp(-(((x - 112) / 34) ** 2 + ((y - 98) / 11) ** 2))[..., None]
    brine = brine + shine * 46
    for i, gone in enumerate((slices, slices | small, everything)):
        gone = gone & everything
        soft = ndimage.gaussian_filter(gone.astype(float), 1)[..., None]
        out = img.copy()
        out[:, :, :3] = img[:, :, :3] * (1 - soft) + brine * soft
        keep(out, f'table/muraturi-{i + 1}')

    img = load('table/slanina')
    size = img.shape[:2]
    first = shape(size, [[(100, 206), (170, 146), (214, 128), (222, 146), (216, 160), (132, 216), (112, 214)]], grow=2)
    slices = shape(size, [[(78, 160), (165, 94), (202, 98), (224, 142), (130, 218), (78, 188)]], grow=4)
    block = shape(size, [[(34, 104), (142, 46), (178, 68), (178, 106), (76, 168), (38, 140)]], grow=5)
    knife = shape(size, [[(192, 18), (240, 90), (290, 215), (258, 236), (225, 130), (196, 66)]], grow=3)
    covered = slices | block | knife
    for i, gone in enumerate((first, slices, slices | block)):
        keep(refill_wood(img, gone & ~knife, covered, -22), f'table/slanina-{i + 1}')

    img = load('table/rosii')
    y, x = np.mgrid[:img.shape[0], :img.shape[1]]
    keep(bitten(img, [(272, 218, 44), (225, 262, 36)]), 'table/rosii-1')
    half = shape(img.shape[:2], [[(190, 68), (298, 100), (298, 150), (220, 130)]], [(209, 163, 86)], grow=0)
    alone = img.copy()
    alone[half] = 0
    alone = bitten(np.where(half[..., None], 0, img), [(212, 163, 88)])
    keep(alone, 'table/rosii-2')
    star = (img[:, :, 1] > img[:, :, 0] * .92) & (img[:, :, 3] > 100) & (np.hypot(x - 90, y - 60) < 78)
    star = ndimage.binary_closing(star, iterations=2)
    names, _ = ndimage.label(star)
    star = names == np.argmax(np.bincount(names.ravel())[1:]) + 1
    left = img.copy()
    left[~ndimage.binary_dilation(star)] = 0
    keep(left, 'table/rosii-3')

    img = load('table/sare')
    pepper = (img[:, :, 1] > img[:, :, 0] * 1.12) & (img[:, :, 3] > 60)
    names, _ = ndimage.label(ndimage.binary_closing(pepper, iterations=4))
    pepper = ndimage.binary_dilation(names == np.argmax(np.bincount(names.ravel())[1:]) + 1, iterations=4)
    y, x = np.mgrid[:img.shape[0], :img.shape[1]]
    paper = shape(img.shape[:2], [[(62, 10), (290, 58), (243, 272), (8, 216)]], grow=0)
    under = img.copy()
    near = ndimage.distance_transform_edt(ndimage.binary_dilation(pepper, iterations=11) | (img[:, :, 3] < 200) | (img[:, :, :3].mean(-1) < 196), return_distances=False, return_indices=True)
    under[:, :, :3] = img[near[0], near[1], :3]
    under[:, :, :3] = np.stack([ndimage.gaussian_filter(under[:, :, c], 5) for c in range(3)], -1) + (rng.standard_normal(img.shape[:2]) * 3)[..., None]
    for i, upto in enumerate((205, 150, 112)):
        gone = pepper & (y > upto + 10 * np.sin(x / 5.))
        edge = ndimage.binary_dilation(gone, iterations=2) & pepper & ~gone
        out = img.copy()
        shade = ndimage.binary_dilation(gone, iterations=10) & paper & ~pepper
        out[shade, :3] = under[shade, :3]
        out[gone, :3] = under[gone, :3]
        out[gone, 3] = 255 * paper[gone]
        out[edge, :3] = (214, 226, 160)
        keep(out, f'table/sare-{i + 1}')

    img = load('table/paine')
    keep(bitten(img, [(282, 118, 42), (243, 162, 34)]), 'table/paine-1')
    keep(bitten(img, [(282, 118, 70), (228, 170, 58), (196, 76, 34), (160, 220, 30)]), 'table/paine-2')
    keep(bitten(img, [(230, 130, 128), (120, 40, 66), (95, 190, 26)]), 'table/paine-3')

    img = load('table/ulcior')
    y, x = np.mgrid[:img.shape[0], :img.shape[1]]
    r = np.hypot(x - 117, y - 118)
    wine = np.clip((92 - r) / 3, 0, 1)[..., None]
    depth = np.clip(r / 92, 0, 1)[..., None]
    clay = np.array([96, 48, 26.]) * (.45 + .75 * depth ** 2)
    clay = clay * (1 + .1 * np.sin(r * .9))[..., None] + (ndimage.gaussian_filter(rng.standard_normal(r.shape), 1) * 12)[..., None]
    drop = np.exp(-(((x - 126) / 30) ** 2 + ((y - 130) / 24) ** 2) * 2)[..., None]
    clay = clay * (1 - drop * .35)
    out = img.copy()
    out[:, :, :3] = img[:, :, :3] * (1 - wine) + clay * wine
    keep(out, 'table/ulcior-gol')


def without_drink(img, top):
    """Glass with nothing in it: the amber turns to pale grey glass."""
    out = img.copy()
    r, g, b, a = [img[:, :, c] for c in range(4)]
    y = np.mgrid[:img.shape[0], :img.shape[1]][0]
    amber = np.clip((r - b - 26) / 40, 0, 1) * (a > 30) * (y > top)
    amber = ndimage.gaussian_filter(amber, .7)
    grey = r * .3 + g * .59 + b * .11
    glass = np.stack([grey * .42 + 128, grey * .44 + 126, grey * .42 + 118], -1)
    out[:, :, :3] = img[:, :, :3] * (1 - amber[..., None]) + glass * amber[..., None]
    out[:, :, 3] = a * (1 - amber * .28)
    return out


def drinks():
    img = load('things/sticla')
    keep(without_drink(img, img.shape[0] * .26), 'things/sticla-goala')
    img = load('things/pahare')
    names, _ = ndimage.label(img[:, :, 3] > 60)
    spots = sorted(ndimage.find_objects(names), key=lambda s: -(s[0].stop - s[0].start) * (s[1].stop - s[1].start))
    if len(spots) > 1 and spots[1][0].stop - spots[1][0].start > 60:
        one = img[min(spots[:2], key=lambda s: s[1].start)]
    else:
        one = img[:, :img.shape[1] // 2]
    one = one[:round(one.shape[0])]
    keep(one, 'things/pahar-plin')
    keep(without_drink(one, 0), 'things/pahar-gol')


def cat():
    img = Image.open(OUT / 'things/pisica.webp').convert('RGBA')
    big = img.resize((img.width * 4, img.height * 4), Image.LANCZOS)
    d = ImageDraw.Draw(big)
    # The eye on this side of its face.
    x, y = EYE[0] * big.width, EYE[1] * big.height
    d.ellipse((x - 36, y - 27, x + 36, y + 25), fill=INK)
    d.ellipse((x - 30, y - 21, x + 30, y + 19), fill=(214, 186, 74))
    d.ellipse((x - 9, y - 20, x + 9, y + 18), fill=(20, 14, 8))
    d.ellipse((x - 14, y - 15, x - 4, y - 5), fill=(255, 250, 230))
    save(big.resize(img.size, Image.LANCZOS), 'things/pisica-ochi')


EYE = (.811, .672)


def wall():
    img = Image.open(ART / 'things-2.webp').convert('RGBA')
    pixels = np.array(img)
    names, _ = ndimage.label(ndimage.binary_dilation(pixels[:, :, 3] > 40, iterations=5))
    found = [(s, i + 1) for i, s in enumerate(ndimage.find_objects(names)) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 8000]
    found.sort(key=lambda f: (f[0][0].start > 750, f[0][1].start))
    for name, (spot, label) in zip(['', '', '', '', '', 'pipa', '', 'ardei'], found):
        if name:
            one = pixels[spot].copy()
            one[names[spot] != label] = 0
            one = Image.fromarray(one, 'RGBA')
            one.thumbnail((300, 340), Image.LANCZOS)
            save(one, f'things/{name}')


def on_white(name, count, gaps=True):
    """The things on a sheet with a white background, from top left. White that
    reaches the edge is taken away; white inside something stays."""
    img = Image.open(ART / f'{name}.jpg').convert('RGB')
    img.thumbnail((1600, 1600), Image.LANCZOS)
    pixels = np.array(img).astype(float)
    pale = pixels.min(-1) > 236
    names, _ = ndimage.label(pale)
    edge = set(np.unique(np.concatenate([names[0], names[-1], names[:, 0], names[:, -1]]))) - {0}
    sizes = np.bincount(names.ravel())
    # Gaps such as those between ribbons or legs are background as well.
    holes = {i for i in range(1, len(sizes)) if gaps and sizes[i] > (120 if gaps is True else gaps)}
    back = np.isin(names, list(edge | holes))
    solid = ndimage.binary_opening(~back, iterations=1)
    alpha = np.clip(ndimage.gaussian_filter(solid.astype(float), .8) * 2 - .75, 0, 1)
    # The rim has some of the white in it, so it takes the colour next to it.
    near = ndimage.distance_transform_edt(~ndimage.binary_erosion(solid, iterations=2), return_distances=False, return_indices=True)
    rim = ~ndimage.binary_erosion(solid, iterations=2)
    pixels[rim] = pixels[near[0], near[1]][rim]
    out = np.dstack([pixels, alpha * 255]).astype(np.uint8)
    if count is None:
        return Image.fromarray(out, 'RGBA')
    groups, _ = ndimage.label(ndimage.binary_dilation(solid, iterations=6))
    found = []
    for i, spot in enumerate(ndimage.find_objects(groups)):
        if (spot[0].stop - spot[0].start) * (spot[1].stop - spot[1].start) < 20000:
            continue
        one = out[spot].copy()
        one[groups[spot] != i + 1] = 0
        one = Image.fromarray(one, 'RGBA')
        found.append((spot[0].start // 500, spot[1].start, one.crop(one.getbbox())))
    assert len(found) == count, len(found)
    return [one for *_, one in sorted(found, key=lambda f: f[:2])]


def from_grid(name, columns, rows, gaps=True):
    """One picture from each cell, whatever number of parts it has."""
    whole = on_white(name, None, gaps)
    w, h = whole.width / columns, whole.height / rows
    for i in range(columns * rows):
        x, y = i % columns * w, i // columns * h
        one = whole.crop((round(x), round(y), round(x + w), round(y + h)))
        yield one.crop(one.getbbox())


def title_plate():
    """The plate with the acorn and its towel, beside the title. It's cut out of
    the wooden wall by being pale: what's inside its outline comes along."""
    one = Image.open(ART / 'title-plate.jpg').convert('RGB')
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


def surprises():
    *plates, arm = on_white('eggs-and-paw', 4)
    for name, one in zip(('oua', 'oua-1', 'oua-3'), plates):
        one.thumbnail((300, 300), Image.LANCZOS)
        save(one, f'table/{name}', 80)
    arm.thumbnail((460, 460), Image.LANCZOS)
    save(arm, 'table/laba', 80)
    found = sorted(on_white('bear-snail-star', 3), key=lambda one: one.width / one.height)
    for name, one, size in zip(('steaua', 'urs', 'melc'), found, (340, 280, 150)):
        one.thumbnail((size, size), Image.LANCZOS)
        save(one, f'things/{name}', 84)
    boards = sorted(on_white('cozonac-calendar', 4), key=lambda one: one.width < one.height)
    for name, one in zip(('cozonac', 'cozonac-1', 'cozonac-2'), boards):
        one.thumbnail((360, 360), Image.LANCZOS)
        save(one, f'table/{name}', 80)
    boards[3].thumbnail((260, 260), Image.LANCZOS)
    save(boards[3], 'things/calendar', 84)
    # In the order of NOTCHES in js/raboj.js.
    notches = ['prima', 'toate', 'greu', 'serie', 'licitatie', 'patruzeci', 'zero', 'foc', 'asul', 'popa', 'nunta', 'zi', 'zile', 'oaspeti', 'sticla', 'blide', 'pisica', 'lampa', 'furt', 'urs']
    for name, one in zip(notches, from_grid('emblems', 5, 4)):
        one.thumbnail((120, 120), Image.LANCZOS)
        save(one, f'raboj/{name}', 82)



def white_to_clear(one):
    """For fine scrollwork: as much of each pixel as was white becomes see-through,
    so nothing pale is left between the stems."""
    pixels = np.array(one).astype(float)
    alpha = np.clip((250 - pixels[:, :, :3].min(-1)) / 110, 0, 1)
    colour = np.clip((pixels[:, :, :3] - 255 * (1 - alpha[..., None])) / np.maximum(alpha, .02)[..., None], 0, 255)
    return Image.fromarray(np.dstack([colour, alpha * 255]).astype(np.uint8), 'RGBA')


def settings():
    names = ['viteza', 'atingere', 'taiat', 'puncte', 'indicii', 'semne', 'litere', 'casa', 'efecte', 'muzica', 'fara', 'vorba']
    white = ['casa', 'vorba', 'litere', 'semne', 'fara']  # white themselves, so what's white in them stays
    fine = from_grid('settings', 4, 3, gaps=8)  # the slit between the bow and its hair
    for name, cut, whole, thin in zip(names, from_grid('settings', 4, 3), from_grid('settings', 4, 3, gaps=False), fine):
        one = whole if name in white else thin if name == 'muzica' else cut
        one.thumbnail((130, 130), Image.LANCZOS)
        save(one, f'setari/{name}', 84)
        if name == 'vorba':
            save(one, 'raboj/vorbe', 84)  # magpies on the tally stick as well


def hands():
    """What's drawn on the buttons at the table. The edge of the table and the
    hatching under things are too thin for this size, so only what's solid stays."""
    names = ['trag', 'stau', 'pas', 'cred', 'minti', 'bat', 'inchid', 'schimb', 'ultima', 'toate', 'iau', 'pastrez']
    img = Image.open(ART / 'hands.jpg').convert('RGB')
    img.thumbnail((1600, 1600), Image.LANCZOS)
    w, h = img.width / 4, img.height / 3
    for i, name in enumerate(names):
        x, y = i % 4 * w, i // 4 * h
        one = img.crop((round(x), round(y), round(x + w), round(y + h)))
        pixels = np.array(one).astype(float)
        pale = pixels.min(-1) > 236
        parts, _ = ndimage.label(pale)
        edge = set(np.unique(np.concatenate([parts[0], parts[-1], parts[:, 0], parts[:, -1]]))) - {0}
        solid = ~np.isin(parts, list(edge))
        core = ndimage.binary_opening(solid, iterations=6)
        parts, count = ndimage.label(core)
        sizes = np.bincount(parts.ravel())
        core = np.isin(parts, [k for k in range(1, count + 1) if sizes[k] > 1500])
        solid &= ndimage.binary_dilation(core, iterations=4)
        # A pale rim, so that a brown sleeve can be told from a brown plank.
        rim = ndimage.binary_dilation(solid, iterations=5)
        alpha = np.clip(ndimage.gaussian_filter(rim.astype(float), 1.2) * 2 - .5, 0, 1)
        inside = np.clip(ndimage.gaussian_filter(solid.astype(float), .8) * 2 - .5, 0, 1)[..., None]
        pixels = pixels * inside + np.array([251, 241, 217]) * (1 - inside)
        one = Image.fromarray(np.dstack([pixels, alpha * 255]).astype(np.uint8), 'RGBA')
        one = one.crop(one.getbbox())
        one.thumbnail((132, 132), Image.LANCZOS)
        save(one, f'maini/{name}', 84)


# The four panels of a sheet: the white round them and half of what's between them, in parts of the sheet.
SEASONS = ['primavara', 'vara', 'toamna', 'iarna']
MARGINS = {'florea': (.0148, .0255, .0076, .013), 'vasile': (0, 0, .0045, .0075), 'patru': (.021, .0355, .0092, .0145), 'ileana': (.021, .0355, .0092, .0145), 'hans': (.0162, .0282, .0092, .0145), 'aron': (0, 0, .0045, .0075)}


def seasons():
    for who, (mx, my, gx, gy) in MARGINS.items():
        img = Image.open(ART / 'anotimpuri' / f'{who}.jpg').convert('RGB')
        w, h = img.size
        for i, season in enumerate(SEASONS):
            left, right = ((.5 + gx) if i % 2 else mx) * w, ((1 - mx) if i % 2 else .5 - gx) * w
            top, bottom = ((.5 + gy) if i // 2 else my) * h, ((1 - my) if i // 2 else .5 - gy) * h
            # A little less all round, for the ink line, and the shape it has behind the table.
            left, right = left + 7, right - 7
            bottom -= .025 * (bottom - top)
            one = img.crop((round(left), round(bottom - (right - left) * 559 / 1200), round(right), round(bottom)))
            save(one.resize((1200, 559), Image.LANCZOS), f'places/{who}-{season}', 60)


def animals():
    # Too wide for a grid, so where each stands: left, right and which row.
    spots = {'gaina': (.06, .32, 0), 'oaie': (.37, .63, 0), 'gaste': (.655, .96, 0), 'caruta': (.035, .385, 1), 'barza': (.41, .6, 1), 'bou': (.652, .965, 1), 'caine': (.04, .33, 2), 'iepure': (.385, .6, 2), 'sanie': (.625, .975, 2)}
    cut, whole = on_white('animale', None, gaps=15), on_white('animale', None, gaps=False)
    for name, (left, right, row) in spots.items():
        one = cut if name in ('caruta', 'sanie', 'iepure') else whole  # the others are white themselves
        w, h = one.size
        one = one.crop((round(left * w), round((.03, .355, .68)[row] * h), round(right * w), round((.34, .67, .97)[row] * h)))
        one = one.crop(one.getbbox())
        one.thumbnail((420, 230), Image.LANCZOS)
        save(one, f'afara/{name}', 82)


def feasts():
    # In the order of FEASTS in js/holidays.js, without Christmas and Easter.
    names = ['farsang', 'martisor', 'sangeorz', 'sambra', 'rusalii', 'sanziene', 'cununa', 'prune', 'cules', 'andrei', 'nicolae', 'ignat']
    whole = {'farsang', 'sambra', 'andrei', 'ignat'}  # white in themselves
    for name, cut, full in zip(names, from_grid('calendar-sat', 4, 3), from_grid('calendar-sat', 4, 3, gaps=False)):
        one = full if name in whole else cut
        one.thumbnail((260, 260), Image.LANCZOS)
        save(one, f'calendar/{name}', 84)


def museum():
    # The same places in the same order as the customs.
    # In the food the only big gap is the one under the handle.
    for sheet, size, back in (('port', (420, 440), False), ('bucate', (460, 330), 9000), ('obiecte', (420, 340), True)):
        for name, one in zip(['florea', 'vasile', 'patru', 'ileana', 'hans', 'aron'], from_grid(sheet, 3, 2, gaps=back)):
            if (sheet, name) == ('obiecte', 'florea'):
                # The one on the sheet has a body, and a real horn violin has none.
                one = on_white('vioara-cu-goarna', None)
                one = one.crop(one.getbbox())
            one.thumbnail(size, Image.LANCZOS)
            save(one, f'muzeu/{sheet}-{name}', 84)


def map_and_about():
    places = {'busola': 260, 'colt': 260, 'ornament': 700, 'biserica': 150, 'cetate': 170, 'car': 170, 'oi': 170, 'indicator': 130, 'scule': 130, 'litere-plumb': 130, 'lacat': 130, 'pergament': 130}
    for i, ((name, size), one) in enumerate(zip(places.items(), from_grid('map-and-about', 4, 3))):
        if name in ('colt', 'ornament'):
            sheet = Image.open(ART / 'map-and-about.jpg').convert('RGB')
            w, h = sheet.width / 4, sheet.height / 3
            one = white_to_clear(sheet.crop((round(i * w), 0, round((i + 1) * w), round(h))))
            one = one.crop(Image.fromarray((np.array(one)[:, :, 3] > 60).astype(np.uint8) * 255).getbbox())
        one.thumbnail((size, size), Image.LANCZOS)
        save(one, f'harta/{name}' if i < 7 else f'despre/{name}', 84)


# Round the fruit in the four full bowls, without the bowl. Then how far it's
# moved up to lie in the empty one.
HEAPS = {
    'primavara': (145, [(0, 0), (438, 0), (438, 105), (434, 117), (412, 124), (393, 136), (391, 146), (399, 151), (404, 160), (404, 172), (395, 182), (367, 190), (300, 203), (215, 206), (130, 203), (90, 197), (60, 190), (50, 187), (43, 172), (40, 147), (24, 135), (10, 131), (0, 120)]),
    'vara': (111, [(0, 0), (438, 0), (438, 50), (388, 60), (387, 93), (389, 102), (397, 104), (404, 113), (406, 125), (404, 140), (397, 150), (360, 163), (300, 170), (215, 173), (130, 169), (80, 162), (50, 154), (42, 147), (36, 135), (36, 112), (41, 107), (47, 100), (57, 97), (60, 88), (58, 60), (0, 60)]),
    'toamna': (145, [(0, 0), (438, 0), (438, 60), (398, 80), (400, 99), (410, 112), (406, 130), (396, 139), (398, 149), (406, 156), (409, 165), (405, 175), (395, 182), (370, 192), (300, 203), (215, 206), (145, 203), (100, 203), (60, 197), (48, 185), (46, 168), (30, 165), (20, 155), (20, 140), (24, 128), (22, 100), (0, 90)]),
    'iarna': (131, [(0, 0), (438, 0), (438, 90), (418, 100), (417, 135), (412, 150), (400, 160), (370, 169), (300, 175), (215, 177), (130, 174), (70, 169), (40, 161), (28, 152), (24, 140), (22, 95), (0, 90)]),
}


def heaped(one, empty, up, outline):
    """The same bowl for all four, so it doesn't turn when it's emptied."""
    mask = Image.new('L', (one.width * 4, one.height * 4))
    ImageDraw.Draw(mask).polygon([(x * 4, y * 4) for x, y in outline], fill=255)
    pixels = np.array(one).astype(float)
    pixels[:, :, 3] *= np.array(mask.resize(one.size, Image.LANCZOS)) / 255
    fruit = Image.fromarray(pixels.astype(np.uint8), 'RGBA')
    # The near side of the bowl goes over the fruit, from the top of its green.
    bowl = np.array(empty).astype(float)
    green = (bowl[:, :, 1] > bowl[:, :, 0] + 8) & (bowl[:, :, 3] > 200)
    x = np.arange(empty.width)
    middle, half = (empty.width - 1) / 2, empty.width / 2
    round_ = np.sqrt(np.clip(1 - ((x - middle) / half) ** 2, 0, 1))
    tops = []
    for i in x:
        rows = np.nonzero(green[:, i])[0]
        run = len(rows) - 1
        while run > 0 and rows[run] - rows[run - 1] <= 2:
            run -= 1
        tops.append(rows[run] if len(rows) else 0)
    inner = slice(40, -40)
    slope, start = np.polyfit(round_[inner], np.array(tops)[inner], 1)
    y = np.arange(empty.height)[:, None]
    bowl[:, :, 3] *= np.clip(y - (start + slope * round_ - 3), 0, 1)
    whole = Image.new('RGBA', (empty.width, up + empty.height))
    whole.alpha_composite(empty, (0, up))
    whole.alpha_composite(fruit.crop((0, 0, empty.width, min(fruit.height, whole.height))))
    whole.alpha_composite(Image.fromarray(bowl.astype(np.uint8), 'RGBA'), (0, up))
    return whole


def bowls():
    """What's in the bowl on the chest, by season: full, and nearly eaten."""
    names = ['primavara', 'vara', 'toamna', 'primavara-1', 'vara-1', 'toamna-1', 'iarna', 'iarna-1', 'gol']
    found = dict(zip(names, from_grid('blide-sezon', 3, 3, gaps=90)))  # between the stems too
    for name, (up, outline) in HEAPS.items():
        found[name] = heaped(found[name], found['gol'], up, outline)
    wide, high = max(one.width for one in found.values()), max(one.height for one in found.values())
    for name, one in found.items():
        # All on the same foot, so the bowl stays where it is while it empties.
        whole = Image.new('RGBA', (wide, high))
        whole.paste(one, ((wide - one.width) // 2, high - one.height))
        whole.thumbnail((240, 240), Image.LANCZOS)
        save(whole, f'blid/{name}', 84)
    stool, = on_white('scaunel', 1)
    stool.thumbnail((380, 380), Image.LANCZOS)
    save(stool, 'things/scaunel', 84)


def customs():
    """Scenes with uneven edges. Only the white around them goes, not the snow."""
    img = Image.open(ART / 'customs.jpg').convert('RGB')
    w, h = img.width / 3, img.height / 2
    for i, name in enumerate(['florea', 'vasile', 'patru', 'ileana', 'hans', 'aron']):
        x, y = i % 3 * w, i // 3 * h
        one = img.crop((round(x), round(y), round(x + w), round(y + h)))
        dark = np.array(one).min(-1) < 232
        rows, columns = np.nonzero(dark.mean(1) > .02)[0], np.nonzero(dark.mean(0) > .02)[0]
        one = one.crop((columns[0], rows[0], columns[-1] + 1, rows[-1] + 1))
        one = ImageOps.expand(one, 6, (255, 255, 255))
        pixels = np.array(one).astype(float)
        names, _ = ndimage.label(ndimage.binary_erosion(pixels.min(-1) > 238, iterations=3, border_value=1))
        out = ndimage.binary_dilation(names == names[0, 0], iterations=4)
        # The snow runs into the white, so gaps in it are closed again.
        whole = np.pad(~out, 80)
        near = ndimage.distance_transform_edt(~whole) <= 45
        keep_ = ndimage.binary_fill_holes(ndimage.distance_transform_edt(near) > 45)[80:-80, 80:-80] | ~out
        alpha = np.clip(ndimage.gaussian_filter(keep_.astype(float), 2.2) * 2 - 1, 0, 1)
        one = Image.fromarray(np.dstack([pixels, alpha * 255]).astype(np.uint8), 'RGBA')
        one.thumbnail((460, 460), Image.LANCZOS)
        save(one, f'obiceiuri/{name}', 76)


if __name__ == '__main__':
    food()
    drinks()
    cat()
    wall()
    title_plate()
    surprises()
    settings()
    hands()
    map_and_about()
    museum()
    seasons()
    animals()
    feasts()
    customs()
    bowls()
