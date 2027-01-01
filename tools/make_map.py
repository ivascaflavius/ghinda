"""Draws the map of the six places from real county borders into js/map.js, as
if by hand with ink. The places are a part of Romania, so the rest of the
country is there too, fading towards the south and the east. Borders and rivers are from Natural Earth (public domain).

    python3 tools/make_map.py      (needs shapely, numpy)
"""
import json
import math
from pathlib import Path

import numpy as np
from shapely.geometry import LineString, MultiLineString, Point, Polygon, shape
from shapely.ops import linemerge, split, unary_union

ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(1886)

# Which old land each of them speaks for. The game follows those, not the
# counties: Arad is cut along the Mureș, Orșova is in Banat, Zarand in Crișana.
# Sătmar goes with Maramureș, Tășnad and the west of Sălaj with Crișana, and
# Lăpuș was in Transylvania, though it's in Maramureș County today.
# Where nothing better is known, a line by hand: from Reghin to the Niraj.
SZEKLER = [(25.40, 46.70), (25.10, 46.68), (24.92, 46.66), (24.76, 46.58), (24.70, 46.50), (24.74, 46.42), (24.82, 46.36), (25.05, 46.34)]
MURES, OLT = 23, 22  # among the rivers
# Where the portraits go, in degrees.
AT = {'florea': (22.06, 46.96), 'vasile': (23.66, 46.79), 'patru': (21.75, 45.45), 'ileana': (23.5, 47.9), 'hans': (24.75, 45.74), 'aron': (25.72, 46.5)}
# Towns that show whether the borders are where they should be.
TOWNS = {
    'florea': {'Arad': (21.32, 46.18), 'Oradea': (21.92, 47.06), 'Tășnad': (22.58, 47.48), 'Șimleu': (22.80, 47.23), 'Brad': (22.79, 46.13)},
    'ileana': {'Sighet': (23.89, 47.93), 'Baia Mare': (23.58, 47.66), 'Satu Mare': (22.88, 47.79), 'Carei': (22.47, 47.69), 'Negrești-Oaș': (23.44, 47.87), 'Șomcuta Mare': (23.47, 47.51)},
    'vasile': {'Cluj': (23.60, 46.77), 'Deva': (22.90, 45.88), 'Huedin': (23.03, 46.87), 'Târgu Mureș': (24.56, 46.54), 'Reghin': (24.70, 46.77), 'Năsăud': (24.41, 47.28), 'Câmpeni': (23.05, 46.36), 'Târgu Lăpuș': (23.86, 47.45)},
    'patru': {'Timișoara': (21.23, 45.75), 'Lipova': (21.69, 46.07), 'Orșova': (22.40, 44.73), 'Reșița': (21.89, 45.30)},
    'hans': {'Sibiu': (24.15, 45.80), 'Făgăraș': (24.97, 45.84), 'Brașov': (25.59, 45.65), 'Bran': (25.37, 45.52)},
    'aron': {'Miercurea Ciuc': (25.80, 46.36), 'Sovata': (25.07, 46.59), 'Miercurea Nirajului': (24.80, 46.53), 'Bicazu Ardelean': (25.92, 46.84)},
    'bucovina': {'Suceava': (26.25, 47.65), 'Siret': (26.07, 47.94), 'Vatra Dornei': (25.36, 47.35)},
    'moldova': {'Fălticeni': (26.30, 47.46), 'Broșteni': (25.70, 47.24), 'Botoșani': (26.67, 47.75)},
    'oltenia': {'Drobeta': (22.68, 44.64), 'Craiova': (23.80, 44.32)},
}
# The mountains: along a line from one end to the other, how many.
RANGES = [((22.62, 46.72), (22.95, 46.2), 5), ((24.45, 47.72), (25.1, 47.45), 5), ((24.95, 47.2), (25.45, 46.95), 4), ((24.1, 45.55), (25.0, 45.55), 6),
          ((22.45, 45.3), (23.5, 45.4), 6), ((25.3, 45.45), (26.2, 45.65), 5), ((22.0, 45.05), (22.2, 45.3), 2)]
WOODS = [((22.72, 47.36), 3), ((24.6, 46.55), 4), ((22.35, 46.05), 4), ((25.2, 46.75), 3), ((23.35, 45.95), 4), ((22.75, 47.62), 3), ((21.25, 45.75), 3), ((24.35, 47.15), 3)]

WIDE = 1000
WEST, EAST, NORTH, SOUTH = 20.15, 27.15, 48.32, 43.98
SQUEEZE = math.cos(math.radians(46.3))
UNIT = WIDE / ((EAST - WEST) * SQUEEZE)
HIGH = round((NORTH - SOUTH) * UNIT)


def flat(lon, lat):
    return (lon - WEST) * SQUEEZE * UNIT, (NORTH - lat) * UNIT


def wobble(n, size=1.6):
    """A hand isn't steady, but it doesn't jump either."""
    raw = rng.normal(0, 1, n + 12)
    return np.convolve(raw, np.hanning(13) / np.hanning(13).sum(), 'valid')[:n] * size * 2.2


def ink(line, size=1.6, closed=False):
    points = np.array([flat(*p[:2]) for p in line.coords])
    line = LineString(points).simplify(1.1)
    n = max(4, int(line.length / 7))
    points = np.array([line.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)])
    points[:, 0] += wobble(len(points), size)
    points[:, 1] += wobble(len(points), size)
    if closed:
        points[-1] = points[0]
    d = f'M{points[0][0]:.0f} {points[0][1]:.0f}'
    last = np.round(points[0])
    for p in points[1:]:
        now = np.round(p)
        d += f'l{now[0] - last[0]:.0f} {now[1] - last[1]:.0f}'
        last = now
    return d + ('z' if closed else '')


def lines(geometry):
    if geometry.is_empty:
        return []
    if geometry.geom_type == 'LineString':
        return [geometry]
    if geometry.geom_type == 'LinearRing':
        return [LineString(geometry.coords)]
    return [part for piece in geometry.geoms for part in lines(piece)]


def mountain(x, y, size):
    w, h = size, size * rng.uniform(0.95, 1.2)
    top = x + w * rng.uniform(-0.08, 0.08)
    d = f'M{x - w / 2:.0f} {y:.0f}L{x - w * .22:.0f} {y - h * .5:.0f}L{top:.0f} {y - h:.0f}L{x + w * .2:.0f} {y - h * .55:.0f}L{x + w / 2:.0f} {y:.0f}'
    shade = ''.join(f'M{top + w * (.03 + .11 * i):.0f} {y - h * (.86 - .2 * i):.0f}l{w * .06:.0f} {h * (.34 + .06 * i):.0f}' for i in range(3))
    return d, shade


def tree(x, y, size):
    return f'M{x:.0f} {y:.0f}v{-size * .3:.0f}M{x - size * .3:.0f} {y - size * .28:.0f}h{size * .6:.0f}l{-size * .3:.0f} {-size * .8:.0f}z'


def biggest(geometry):
    return max(geometry.geoms, key=lambda g: g.area) if hasattr(geometry, 'geoms') else geometry


def halves(area, line, inside):
    """The part of it on the same side of the line as a point, and the rest."""
    def same(piece):
        crossed = LineString([piece.representative_point(), inside]).intersection(line)
        return crossed.is_empty or len(getattr(crossed, 'geoms', [crossed])) % 2 == 0
    kept = unary_union([piece for piece in split(area, line).geoms if same(piece)])
    return kept, area.difference(kept.buffer(1e-9))


def lands(county, others, rivers):
    """The six the game goes to, and the four beside them."""
    old = {name: Polygon(p).buffer(0) for name, p in json.loads((ROOT / 'art' / 'harta' / 'hotare.json').read_text())['lands'].items()}
    whole = {**county, **others}
    country = unary_union([g.buffer(0.004) for g in whole.values()]).buffer(-0.004)
    # The traced ones don't reach the frontier everywhere, so each takes what's next to it.
    left, part = country, {}
    for name, g in old.items():
        part[name] = g.intersection(country)
        left = left.difference(g)
    for name, g in old.items():
        near = g.buffer(0.06).intersection(left)
        part[name] = unary_union([part[name], near]).buffer(0.002)
        left = left.difference(near)
    # The river at Arad is a little off, and the town must stay north of it.
    mures = LineString([(x, 46.155 if 21.25 < x < 21.37 else y) for x, y in rivers[MURES]['coordinates']])
    south, north = halves(county['Arad'], mures, Point(21.2, 45.95))
    niraj, _ = halves(county['Mures'], LineString(SZEKLER), Point(25.05, 46.55))
    # A bit of the next land may be left on the wrong side of the Mureș.
    florea = unary_union([part['crisana'].difference(south), north])
    patru = unary_union([part['banat'].difference(north), south])
    ileana = part['satmar'].difference(florea)
    rest = part['ardeal'].difference(unary_union([florea, patru, ileana]))
    east = unary_union([niraj, *(whole[c] for c in ('Harghita', 'Covasna', 'Neamt', 'Bacau', 'Vrancea', 'Buzau'))])
    down = unary_union([whole[c] for c in ('Sibiu', 'Brasov', 'Vâlcea', 'Arges', 'Dâmbovita', 'Prahova')])
    region = {'florea': florea, 'patru': patru, 'ileana': ileana, 'aron': rest.intersection(east), 'hans': rest.intersection(down)}
    region['vasile'] = rest.difference(unary_union([region['aron'], region['hans']]))
    tidy = {who: biggest(region[who].buffer(0.012).buffer(-0.02).buffer(0.008)) for who in AT}
    return tidy, {name: part[name] for name in ('bucovina', 'moldova', 'muntenia', 'oltenia')}, country


def between(a, b):
    """The border two lands share."""
    shared = a.boundary.intersection(b.buffer(0.03))
    merged = linemerge(shared) if shared.geom_type == 'MultiLineString' else shared
    return [l for l in lines(merged) if l.length > 0.12]


def main():
    data = json.loads((ROOT / 'art' / 'harta' / 'map.json').read_text())
    county = {name: shape(g).buffer(0) for name, g in data['counties'].items()}
    others = {name: shape(g).buffer(0) for name, g in data['others'].items()}
    region, beside, _ = lands(county, others, data['rivers'])
    for who, towns in TOWNS.items():
        for name, at in towns.items():
            assert (region.get(who) or beside[who]).contains(Point(at)), f'{name} is not in {who}'
    country = unary_union([g.buffer(0.012) for g in [*county.values(), *others.values()]]).buffer(-0.01)
    outside = ink(LineString(max(lines(country.boundary), key=lambda l: l.length).coords), 1.1, True)
    # The old borders beside them. Between Oltenia and Muntenia it's the Olt itself.
    game = unary_union([g.buffer(0.02) for g in region.values()])
    rest = [ink(l, 1.1) for a, b in (('bucovina', 'moldova'), ('muntenia', 'moldova')) for l in between(beside[a], beside[b])]
    olt = between(beside['oltenia'], beside['muntenia'])
    beyond = unary_union([beside['oltenia'], beside['muntenia']]).difference(game)
    olt = [ink(l, 1.0) for l in olt if l.length > 0.1]
    # Neighbours share one border, so draw each only once.
    drawn = {who: ink(LineString(max(lines(g.boundary), key=lambda l: l.length).coords), 1.1, True) for who, g in region.items()}
    rivers = []
    for i, r in enumerate(data['rivers']):
        kept = shape(r).intersection(country)
        if i == OLT:  # past the mountains it's drawn as a border
            kept = kept.difference(beyond)
        rivers += [ink(l, 1.0) for l in lines(kept) if l.length > 0.15]
    faces = [Point(flat(*p)) for p in AT.values()]
    clear = lambda x, y, r: all(math.hypot(f.x - x, f.y + 20 - y) > r for f in faces)
    peaks, shades, trees = [], '', ''
    for (a, b, n) in RANGES:
        for i in range(n):
            t = i / (n - 1)
            x, y = flat(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            x, y = x + rng.uniform(-9, 9), y + rng.uniform(-9, 9) + (10 if i % 2 else 0)
            if clear(x, y, 78):
                peaks.append((y, x, rng.uniform(40, 56)))
    outline = []
    for y, x, size in sorted(peaks):
        d, shade = mountain(x, y, size)
        outline.append(d)
        shades += shade
    for (at, n) in WOODS:
        for i in range(n):
            x, y = flat(*at)
            x, y = x + (i - n / 2) * 21 + rng.uniform(-4, 4), y + rng.uniform(-9, 9)
            if clear(x, y, 80):
                trees += tree(x, y, rng.uniform(22, 29))
    spots = {who: [round(flat(*p)[0] / WIDE * 100, 1), round(flat(*p)[1] / HIGH * 100, 1)] for who, p in AT.items()}
    text = f"""// map.js
// Made by tools/make_map.py from real borders. Don't edit by hand.

export const SIZE = [{WIDE}, {HIGH}];
export const SPOTS = {json.dumps(spots)}; // in percent, where each of them stands
export const REGIONS = {json.dumps(drawn, indent=2)};
export const COUNTRY = '{outside}';
export const OTHERS = '{''.join(rest)}'; // the old borders of Bucovina and Moldova
export const OLT = '{''.join(olt)}'; // between Oltenia and Muntenia
export const RIVERS = '{''.join(rivers)}';
export const PEAKS = {json.dumps(outline)};
export const SHADES = '{shades}';
export const TREES = '{trees}';
"""
    (ROOT / 'js' / 'map.js').write_text(text)
    print(f'js/map.js {len(text) // 1024} KB, {WIDE}x{HIGH}, {len(outline)} mountains')


if __name__ == '__main__':
    main()
