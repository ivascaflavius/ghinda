"""Draws the map of the six places from real county borders into js/map.js, as
if by hand with ink. The places are a part of Romania, so the rest of the
country is there too, fading towards the south and the east. Borders and rivers are from Natural Earth (public domain).

    python3 tools/make_map.py      (needs shapely, numpy)
"""
import json
import math
from pathlib import Path

import numpy as np
from shapely.geometry import LineString, MultiLineString, Point, shape
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(1886)

# Which counties each of them speaks for.
REGIONS = {
    'florea': ['Bihor', 'Arad'],
    'vasile': ['Salaj', 'Cluj', 'Bistrita-Nasaud', 'Mures', 'Alba', 'Hunedoara'],
    'patru': ['Timis', 'Caras-Severin'],
    'ileana': ['Satu Mare', 'Maramures'],
    'hans': ['Sibiu', 'Brasov'],
    'aron': ['Harghita', 'Covasna'],
}
# Where the portraits go, in degrees.
AT = {'florea': (21.9, 46.78), 'vasile': (23.75, 46.75), 'patru': (21.75, 45.45), 'ileana': (23.5, 47.8), 'hans': (24.55, 45.8), 'aron': (25.72, 46.5)}
# The mountains: along a line from one end to the other, how many.
RANGES = [((22.62, 46.72), (22.95, 46.2), 5), ((24.45, 47.72), (25.1, 47.45), 5), ((24.95, 47.2), (25.45, 46.95), 4), ((24.1, 45.55), (25.0, 45.55), 6),
          ((22.45, 45.3), (23.5, 45.4), 6), ((25.3, 45.45), (26.2, 45.65), 5), ((22.0, 45.05), (22.2, 45.3), 2)]
WOODS = [((23.05, 47.2), 4), ((24.6, 46.55), 4), ((22.35, 46.05), 4), ((25.2, 46.75), 3), ((23.35, 45.95), 4), ((22.75, 47.62), 3), ((21.25, 45.75), 3), ((24.35, 47.15), 3)]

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


def main():
    data = json.loads((ROOT / 'art' / 'map.json').read_text())
    county = {name: shape(g).buffer(0) for name, g in data['counties'].items()}
    region = {who: unary_union([county[c].buffer(0.004) for c in names]).buffer(-0.004) for who, names in REGIONS.items()}
    others = {name: shape(g).buffer(0) for name, g in data['others'].items()}
    country = unary_union([g.buffer(0.012) for g in [*county.values(), *others.values()]]).buffer(-0.01)
    outside = ink(LineString(max(lines(country.boundary), key=lambda l: l.length).coords), 1.1, True)
    # The borders among the other counties, each once.
    rest = []
    names = list(others)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            shared = others[a].buffer(0.012).intersection(others[b].boundary)
            if not shared.is_empty:
                merged = linemerge(shared) if shared.geom_type == 'MultiLineString' else shared
                rest += [ink(l) for l in lines(merged) if l.length > 0.12]
    # Neighbours share one border, so draw each only once.
    drawn = {who: ink(LineString(max(lines(g.boundary), key=lambda l: l.length).coords), 1.1, True) for who, g in region.items()}
    land = unary_union([g.buffer(0.01) for g in region.values()])
    inner = []
    for names in REGIONS.values():
        for i, a in enumerate(names):
            for b in names[i + 1:]:
                shared = county[a].buffer(0.006).intersection(county[b].boundary)
                if not shared.is_empty:
                    merged = linemerge(shared) if shared.geom_type == 'MultiLineString' else shared
                    inner += [ink(l) for l in lines(merged) if l.length > 0.08]
    rivers = []
    for r in data['rivers']:
        kept = shape(r).intersection(country)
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
export const OTHERS = '{''.join(rest)}'; // counties the game doesn't go to
export const COUNTIES = '{''.join(inner)}';
export const RIVERS = '{''.join(rivers)}';
export const PEAKS = {json.dumps(outline)};
export const SHADES = '{shades}';
export const TREES = '{trees}';
"""
    (ROOT / 'js' / 'map.js').write_text(text)
    print(f'js/map.js {len(text) // 1024} KB, {WIDE}x{HIGH}, {len(outline)} mountains')


if __name__ == '__main__':
    main()
