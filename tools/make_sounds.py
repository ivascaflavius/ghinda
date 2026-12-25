"""Makes every sound and tune in sounds/ from scratch, so none has a license
of its own. Objects are described by how they ring: a table is a set of wooden
tones that die away fast, a card is paper rubbing and slapping, a string is
plucked and left to fade. Needs numpy, scipy and ffmpeg.

    python3 tools/make_sounds.py
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
OUT = Path(__file__).resolve().parent.parent / 'sounds'
rng = np.random.default_rng(1886)


# ---------- building blocks

def silence(seconds):
    return np.zeros(int(seconds * SR))


def put(track, sound, at, gain=1.0):
    i = int(at * SR)
    n = min(len(sound), len(track) - i)
    if n > 0:
        track[i:i + n] += sound[:n] * gain


def band(x, low, high, order=2):
    return sosfilt(butter(order, [low, high], 'band', fs=SR, output='sos'), x)


def lowpass(x, freq, order=2):
    return sosfilt(butter(order, freq, 'low', fs=SR, output='sos'), x)


def highpass(x, freq, order=2):
    return sosfilt(butter(order, freq, 'high', fs=SR, output='sos'), x)


def noise(seconds):
    return rng.standard_normal(int(seconds * SR))


def near(x, by=0.05):
    return x * (1 + rng.uniform(-by, by))


def modes(table, seconds, spread=0.03):
    """Something hard that's struck: (tone, loudness, seconds to fade by 60 dB)."""
    t = np.arange(int(seconds * SR)) / SR
    out = np.zeros_like(t)
    for freq, gain, fade in table:
        out += near(gain, 0.3) * np.exp(-6.9 * t / near(fade, 0.15)) * np.sin(2 * np.pi * near(freq, spread) * t)
    return out


# A thick fir table on trestles: a dull body, and boards that answer above it.
WOOD = [(78, 0.55, 0.22), (124, 1.0, 0.19), (187, 0.8, 0.15), (243, 0.7, 0.13), (331, 0.6, 0.10), (438, 0.5, 0.08),
        (566, 0.42, 0.065), (742, 0.34, 0.05), (958, 0.26, 0.04), (1290, 0.18, 0.03), (1710, 0.12, 0.022), (2350, 0.07, 0.016)]
GLASS = [(2140, 0.5, 0.16), (3370, 0.7, 0.12), (4890, 0.45, 0.08), (6420, 0.25, 0.05)]


def wood(force=1.0, soft=2.0, seconds=0.4):
    """soft: milliseconds of contact. A knuckle is short and bright, a palm long and dull."""
    n = max(3, int(soft / 1000 * SR))
    touch = np.hanning(n + 2)[1:-1]
    return force * fftconvolve(modes(WOOD, seconds), touch / touch.sum())[:int(seconds * SR)]


def rub(seconds, low, high, rough=90, peak=0.4):
    """Paper sliding: noise that catches on its way, louder in the middle."""
    n = int(seconds * SR)
    x = band(noise(seconds), low, high)
    grain = np.abs(lowpass(noise(seconds), rough * 2)) ** 1.3
    grain /= grain.max() + 1e-9
    t = np.linspace(0, 1, n)
    shape = np.where(t < peak, (t / peak) ** 1.5, ((1 - t) / (1 - peak)) ** 1.6)
    return x * (0.25 + grain) * shape


def slap(hard=1.0, fade=0.02):
    """A thick card landing flat: a puff of air, then the paper itself."""
    seconds = fade * 5
    t = np.arange(int(seconds * SR)) / SR
    rise = np.minimum(1, t / 0.0012)
    puff = lowpass(noise(seconds), 750) * np.exp(-t / fade) * 2.2
    paper = band(noise(seconds), 900, 5200) * np.exp(-t / (fade * 0.42))
    return hard * rise * (puff + paper)


def tick(seconds=0.008, low=900, high=6000):
    t = np.arange(int(seconds * 5 * SR)) / SR
    return band(noise(seconds * 5), low, high) * np.exp(-t / seconds)


def small_room(seconds=0.3, dull=3800):
    t = np.arange(int(seconds * SR)) / SR
    ir = lowpass(noise(seconds), dull) * np.exp(-6.9 * t / seconds)
    ir[:int(0.004 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum())


def in_room(x, wet=0.16, seconds=0.3):
    return np.concatenate([x, silence(seconds)]) + wet * np.pad(fftconvolve(x, small_room(seconds)), (0, 1))[:len(x) + int(seconds * SR)]


# ---------- the sounds of the game

def card():
    x = silence(0.4)
    put(x, rub(near(0.1, 0.2), 1300, 7000), 0, 0.16)
    put(x, slap(0.5, near(0.013, 0.2)), 0.075, 0.42)
    put(x, wood(0.32, 5), 0.076)
    return x


def slam():
    x = silence(0.5)
    put(x, slap(1.0, near(0.02, 0.15)), 0, 0.8)
    put(x, wood(1.0, 2.6, 0.45), 0.001)
    return x


def pound():
    """The whole palm on the card, on the table. The lamp glass shivers, and
    whatever else is on the table comes back down."""
    x = silence(0.9)
    put(x, slap(1.0, 0.03), 0, 1.7)
    put(x, wood(2.1, 4.5, 0.6), 0.0005)
    put(x, wood(0.9, 1.4, 0.4), 0.002)
    for d in (0.05, 0.083, 0.11, 0.131, 0.148):
        put(x, modes(GLASS, 0.2), near(d, 0.08), 0.035 * np.exp(-d * 6))
    for d in (0.09, 0.14, 0.17, 0.215):
        put(x, wood(0.16, 1.2, 0.2), near(d, 0.1), np.exp(-d * 4))
        put(x, tick(0.004), near(d, 0.1), 0.05)
    return x


def draw():
    x = silence(0.2)
    put(x, rub(near(0.12, 0.2), 1100, 7500, 130, 0.6), 0, 0.3)
    put(x, tick(0.004, 1200, 5000), 0.1, 0.12)
    return x


def collect():
    x = silence(0.5)
    for i in range(4):
        put(x, rub(near(0.13, 0.2), 900, 6000), i * 0.055 + rng.uniform(0, 0.015), 0.22)
    put(x, slap(0.4, 0.012), 0.27, 0.35)
    put(x, wood(0.3, 5), 0.271)
    return x


def shuffle():
    """By hand, as at home: small packets sliding off into the palm, then the
    pack knocked square on the table. Not the ripple of a casino."""
    x = silence(1.1)
    at = 0.0
    for i in range(7):
        put(x, rub(near(0.09, 0.2), 1000, 6500, 160, 0.55), at, near(0.26, 0.2))
        put(x, slap(0.35, 0.009), at + 0.07, near(0.3, 0.2))
        put(x, lowpass(tick(0.012, 200, 1400), 1400), at + 0.07, 0.25)
        at += near(0.098, 0.12)
    for d, g in ((0.02, 0.34), (0.15, 0.26)):
        put(x, wood(g, 3), at + d)
        put(x, tick(0.006), at + d, 0.14)
    return x


def cut():
    x = silence(0.7)
    put(x, rub(0.16, 1000, 6500, 120, 0.5), 0, 0.3)
    put(x, wood(0.38, 4), 0.2)
    put(x, slap(0.4, 0.011), 0.2, 0.35)
    put(x, rub(0.13, 1000, 6500, 120, 0.5), 0.31, 0.26)
    put(x, slap(0.6, 0.012), 0.43, 0.45)
    put(x, wood(0.42, 4), 0.431)
    return x


def knuckles():
    x = silence(0.6)
    for d, g in ((0, 1.0), (near(0.15, 0.08), 0.75)):
        put(x, wood(g, 1.1, 0.35), d)
        put(x, tick(0.003, 700, 3500), d, 0.16 * g)
    return x


def corn():
    x = silence(0.5)
    for d in np.sort(rng.uniform(0, 0.17, 5)):
        g = rng.uniform(0.4, 1)
        put(x, modes([(1480, 0.5, 0.03), (2260, 0.4, 0.022), (3350, 0.2, 0.014)], 0.08, 0.15), d, 0.3 * g)
        put(x, wood(0.16 * g, 0.9, 0.15), d)
    return x


def chalk():
    x = silence(0.45)
    for d, long in ((0, 0.1), (0.17, 0.13)):
        put(x, tick(0.004, 1500, 6000), d, 0.3)
        put(x, rub(long, 2300, 6800, 240, 0.3), d, 0.3)
        put(x, wood(0.08, 1.5, 0.15), d)
    return x


def drawer():
    x = silence(0.75)
    put(x, rub(0.36, 160, 1100, 45, 0.6), 0, 0.9)
    put(x, rub(0.3, 1200, 3200, 60, 0.6), 0.03, 0.08)
    put(x, wood(0.8, 4, 0.4), 0.35)
    put(x, modes([(1890, 0.5, 0.06), (2730, 0.4, 0.05), (4100, 0.2, 0.04)], 0.12), 0.37, 0.07)
    return x


def tap():
    return wood(0.3, 3.5, 0.15) + np.pad(tick(0.004, 600, 2600), (0, int(0.15 * SR)))[:int(0.15 * SR)] * 0.06


def clink():
    """Two small glasses, and one set back down."""
    x = silence(1.1)
    for d, pitch, g in ((0, 1, 1.0), (0.028, 1.17, 0.7)):
        put(x, modes([(f * pitch, a, t * 3.2) for f, a, t in GLASS], 1.0, 0.01), d, g)
        put(x, tick(0.001, 2500, 9000), d, 0.3)
    put(x, wood(0.8, 2, 0.35), 0.42)
    return x


def purr():
    """A cat, in and out: little pulses in the throat, 26 a second."""
    x = silence(2.6)
    at = 0.0
    while at < 2.5:
        breath = 0.35 + 0.65 * abs(np.sin(np.pi * at / 1.25))
        put(x, lowpass(tick(near(0.013, 0.1), 70, 700), 520), at, breath * near(1, 0.15))
        at += near(0.0385 if at % 2.5 < 1.25 else 0.043, 0.04)
    return x * np.minimum(1, np.minimum(np.arange(len(x)) / 4000, np.arange(len(x))[::-1] / 9000))


def no():
    x = silence(0.35)
    put(x, lowpass(wood(0.7, 7, 0.2), 420), 0)
    put(x, lowpass(wood(0.5, 7, 0.2), 420), 0.11)
    return x


# ---------- strings

STRINGS = {
    # rings: seconds until an A3 has faded; soft: how dull the pluck is
    'chitara': dict(rings=5.0, dull=0.42, pick=0.17, soft=3400, body=[(104, 1.0), (207, 0.8), (392, 0.35)]),
    'bas': dict(rings=3.6, dull=0.62, pick=0.28, soft=900, body=[(62, 1.0), (108, 0.9), (190, 0.4)]),
    'cobza': dict(rings=2.6, dull=0.34, pick=0.12, soft=5200, body=[(180, 0.7), (330, 0.6), (610, 0.4)]),
}


def pluck(freq, seconds, kind='chitara', velocity=0.8):
    s = STRINGS[kind]
    total = SR / freq - 1  # the filter below holds it up by one sample
    n = int(total)
    f = total - n
    burst = rng.uniform(-1, 1, n + 2)
    burst = lowpass(np.tile(burst, 3), s['soft'] * (0.55 + 0.6 * velocity), 1)[n + 2:2 * (n + 2)]
    p = max(1, int(s['pick'] * n))
    burst = burst - np.roll(burst, p)  # where along the string it's plucked
    burst /= np.abs(burst).max()
    length = int(seconds * SR)
    y = np.zeros(length + n + 4)
    y[:n + 2] = burst
    d = s['dull'] / 2 * min(1, (300 / freq) ** 1.3)
    taps = np.convolve([d, 1 - 2 * d, d], [1 - f, f])
    # The filter itself takes something away, so give it back to the note.
    keeps = np.abs(taps @ np.exp(-2j * np.pi * freq / SR * np.arange(4)))
    wanted = 10 ** (-3 / (s['rings'] * (220 / freq) ** 0.5 * freq))
    taps *= min(wanted / keeps, 0.99995)
    step = max(1, n - 1)
    for i in range(n + 3, length + n + 4, step):  # a period at a time
        j = min(i + step, len(y))
        for k, w in enumerate(taps):
            y[i:j] += w * y[i - n - k:j - n - k]
    y = y[:length]
    body = sum(g * band(y, c * 0.86, c * 1.16, 1) for c, g in s['body'])
    y = highpass(y * 0.75 + body * 0.9, 40)
    fade = int(0.05 * SR)
    y[-fade:] *= np.linspace(1, 0, fade)
    y[:40] *= np.linspace(0, 1, 40)
    return velocity * y / (np.abs(y).max() + 1e-9)


NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def hz(note):
    step = NAMES[note[0]] + note.count('#') - note.count('b')
    return 440 * 2 ** ((step + 12 * (int(note[-1]) + 1) - 69) / 12)


def few(notes, gap=0.09, seconds=1.6, kind='chitara', velocity=0.7):
    x = silence(seconds + gap * len(notes))
    for i, note in enumerate(notes):
        put(x, pluck(hz(note), seconds, kind, near(velocity, 0.08)), i * gap)
    return x * np.concatenate([np.ones(len(x) // 2), np.linspace(1, 0, len(x) - len(x) // 2)])


# ---------- the tunes

CHORDS = {
    'Dm': ('D2', ['A3', 'D4', 'F4']), 'Gm': ('G2', ['Bb3', 'D4', 'G4']), 'Bb': ('Bb1', ['Bb3', 'D4', 'F4']), 'F': ('F2', ['A3', 'C4', 'F4']),
    'A7': ('A1', ['G3', 'C#4', 'E4']), 'D7': ('D2', ['A3', 'C4', 'F#4']), 'C7': ('C2', ['Bb3', 'E4', 'G4']), 'Fa': ('A1', ['A3', 'C4', 'F4']),
    'G': ('G2', ['B3', 'D4', 'G4']), 'C': ('C2', ['C4', 'E4', 'G4']), 'Em': ('E2', ['B3', 'E4', 'G4']), 'Am': ('A1', ['A3', 'C4', 'E4']), 'Dd': ('D2', ['A3', 'C4', 'F#4']),
}
FIFTH = {'G': 'D2', 'C': 'G2', 'Em': 'B1', 'Am': 'E2', 'Dd': 'A1'}

# A slow waltz for the evening: chord, then the melody as note:beats.
WALTZ = """
Dm A4:2 D5:1 | Dm F5:2 E5:1 | Gm Bb4:1 D5:1 G5:1 | Dm F5:3 | Bb D5:2 C5:1 | F A4:2 C5:1 | A7 Bb4:1 A4:1 G4:1 | Dm A4:3
Dm A4:2 D5:1 | D7 F#5:2 D5:1 | Gm G5:2 F5:1 | Gm D5:2 Bb4:1 | Dm A4:1 D5:1 F5:1 | A7 E5:2 C#5:1 | Dm D5:3 | Dm -:3
F C5:1 F5:1 A5:1 | C7 G5:2 E5:1 | C7 G5:1 F5:1 E5:1 | F F5:2 C5:1 | Bb D5:1 F5:1 Bb5:1 | Fa A5:2 F5:1 | Gm G5:1 F5:1 D5:1 | A7 E5:2 C#5:1
Dm A4:2 D5:1 | Dm F5:2 E5:1 | Gm D5:1 G5:1 Bb5:1 | Dm A5:3 | Bb F5:1 D5:1 Bb4:1 | A7 C#5:1.5 E5:.5 A4:1 | Dm D5:3 | Dm -:3
"""
A1 = 'G B4:.5 D5:.5 G5:.5 D5:.5 | G B5:.5 A5:.5 G5:1 | C E5:.5 G5:.5 E5:.5 C5:.5 | G D5:1 B4:1 | Dd A4:.5 C5:.5 F#5:.5 C5:.5 | Dd E5:.5 D5:.5 C5:1 |'
POLKA = f"""
{A1} G B4:.5 D5:.5 G5:.5 B5:.5 | Dd A5:1 F#5:1
{A1} Dd A5:.5 F#5:.5 E5:.5 F#5:.5 | G G5:1.5 -:.5
Em G5:1 E5:.5 F#5:.5 | Em G5:.5 F#5:.5 E5:1 | Am C5:.5 E5:.5 A5:1 | Am G5:.5 F#5:.5 E5:1 | Dd F#5:1 D5:.5 E5:.5 | Dd F#5:.5 E5:.5 D5:1 | G B4:.5 D5:.5 G5:.5 F#5:.5 | Dd E5:.5 D5:.5 C5:.5 A4:.5
{A1} Dd A5:.5 F#5:.5 E5:.5 F#5:.5 | G G5:1.5 -:.5
"""


def bars(text):
    for bar in text.replace('\n', '|').split('|'):
        if bar.split():
            chord, *melody = bar.split()
            yield chord, [(m.split(':')[0], float(m.split(':')[1])) for m in melody]


def tune(text, beat, beats, waltz):
    """Three players: bass, chords and the melody. Nobody is quite on time."""
    parts = list(bars(text))
    total = len(parts) * beats * beat
    tracks = {name: silence(total + 3) for name in ('bas', 'acorduri', 'melodie')}
    late = lambda by=0.011: max(0, rng.normal(0.012, by))
    for i, (chord, melody) in enumerate(parts):
        at = i * beats * beat
        low, high = CHORDS[chord]
        ends = waltz and i % 8 == 7
        put(tracks['bas'], pluck(hz(low), beats * beat * 1.05, 'bas', near(0.85, 0.1)), at + late())
        if waltz:
            for b in ([1] if ends or i % 4 == 3 else [1, 2]):
                for k, note in enumerate(high):
                    put(tracks['acorduri'], pluck(hz(note), beat * (2.2 if b == 1 else 1.1), 'chitara', near(0.42 if b == 1 else 0.3, 0.15)), at + b * beat + k * 0.022 + late())
        else:
            put(tracks['bas'], pluck(hz(FIFTH[chord]), beat, 'bas', near(0.65, 0.1)), at + beat + late(0.006))
            for b in (0.5, 1.5):
                for k, note in enumerate(high):
                    put(tracks['acorduri'], pluck(hz(note), beat * 0.42, 'chitara', near(0.42, 0.15)), at + b * beat + k * 0.007 + late(0.006))
        b = 0
        for note, long in melody:
            if note != '-':
                strong = 0.85 if b == 0 else 0.68
                put(tracks['melodie'], pluck(hz(note), min(long * beat * 1.7 + 0.4, 3), 'chitara' if waltz else 'cobza', near(strong, 0.1)), at + b * beat + late())
                # Long notes at the waltz get an echo an octave below.
                if waltz and long >= 3:
                    put(tracks['melodie'], pluck(hz(note) / 2, 2.4, 'chitara', 0.32), at + (b + 1) * beat + late())
            b += long
    n = int(total * SR)
    # The end rings on into the beginning, so it comes round without a seam.
    round_ = lambda x: x[:n] + np.pad(x[n:], (0, n - (len(x) - n)))
    mix = {'bas': (0.62, 0.0), 'acorduri': (0.5, -0.35), 'melodie': (0.8, 0.22)}
    left, right = np.zeros(n), np.zeros(n)
    for name, (gain, pan) in mix.items():
        x = round_(tracks[name]) * gain
        left += x * np.sqrt((1 - pan) / 2)
        right += x * np.sqrt((1 + pan) / 2)
    out = []
    for x in (left, right):
        hall = np.pad(small_room(1.1, 2900), (int(0.018 * SR), 0))
        wet = fftconvolve(x, hall)
        out.append(lowpass(x + 0.2 * (wet[:n] + np.pad(wet[n:2 * n], (0, max(0, n - len(wet[n:2 * n]))))), 7500, 1))
    return np.stack(out, 1)


# ---------- the room

def loop(x, seconds):
    """Ends where it began."""
    n = int(seconds * SR)
    extra = len(x) - n
    fade = np.linspace(0, 1, extra)
    x = x.copy()
    x[:extra] = x[:extra] * np.sqrt(fade) + x[n:] * np.sqrt(1 - fade)
    return x[:n]


def stove(seconds=17):
    n = seconds + 1
    x = lowpass(np.cumsum(noise(n)) * 0.002, 260)
    x = highpass(x, 45)
    x = 0.05 * x / np.abs(x).max()
    x += lowpass(noise(n), 900) * 0.006 * (1 + 0.5 * np.interp(np.arange(n * SR) / SR, np.arange(n + 1), rng.uniform(-1, 1, n + 1)))
    at = 0
    while at < n - 0.3:
        for _ in range(rng.integers(1, 7)):  # they come in little runs
            size = rng.pareto(2.2) * 0.05 + 0.02
            c = rng.uniform(700, 4200)
            put(x, tick(rng.uniform(0.0008, 0.004), c * 0.6, min(c * 1.9, 9000)), at, min(size, 0.5))
            at += rng.exponential(0.06)
        at += rng.exponential(0.75)
    return loop(x[:n * SR], seconds)


def clock(seconds=8):
    x = silence(seconds)
    box = [(212, 0.5, 0.09), (405, 0.7, 0.07), (890, 0.5, 0.045), (1730, 0.45, 0.03), (2920, 0.4, 0.02), (4300, 0.2, 0.012)]
    for i in range(seconds):
        lower = 1 if i % 2 else 0.86
        put(x, modes([(f * lower, g, t) for f, g, t in box], 0.2, 0.004), i + 0.02, 0.8 if i % 2 else 0.65)
        put(x, tick(0.0015, 1800, 8000), i + 0.02, 0.2)
        put(x, tick(0.001, 1500, 6000), i + 0.058, 0.06)
    return x


# ---------- to files

def write(name, x, peak, rate=None):
    x = np.atleast_2d(x.T).T
    x = x * (peak / np.abs(x).max())
    data = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-',
                    '-codec:a', 'libmp3lame', '-b:a', rate or '80k', str(OUT / f'{name}.mp3')], input=data, check=True)


def trimmed(x):
    loud = np.nonzero(np.abs(x) > np.abs(x).max() * 0.003)[0]
    x = x[:loud[-1] + 1].copy()
    fade = min(len(x), int(0.02 * SR))
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


# How loud each is, and how many different ones there are.
EFFECTS = {
    card: (0.36, 4), slam: (0.62, 3), pound: (0.97, 3), draw: (0.2, 4), collect: (0.3, 2), shuffle: (0.36, 2), cut: (0.4, 2),
    knuckles: (0.6, 3), corn: (0.3, 3), chalk: (0.24, 2), drawer: (0.42, 2), tap: (0.16, 2), no: (0.3, 1), clink: (0.3, 2), purr: (0.3, 1),
}
STRUMS = {
    'call': (few(['A4', 'D5', 'F5'], 0.07), 0.42), 'good': (few(['D4', 'F#4', 'A4', 'D5', 'F#5'], 0.085, 2.2), 0.5),
    'bad': (few(['F4', 'E4', 'D4', 'A3'], 0.2, 2.0), 0.42), 'caught': (few(['A4', 'Eb4'], 0.13, 1.5, 'cobza'), 0.42), 'honest': (few(['A3', 'E4', 'A4'], 0.1, 1.7), 0.42),
}

if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob('*.mp3'):
        old.unlink()
    for make, (peak, count) in EFFECTS.items():
        for i in range(count):
            write(f'{make.__name__}-{i + 1}', trimmed(in_room(make())), peak)
    for name, (x, peak) in STRUMS.items():
        write(f'{name}-1', trimmed(in_room(x, 0.2, 0.7)), peak)
    write('soba', stove(), 0.5, '56k')
    write('ceas', in_room(clock(), 0.25, 0.4)[:8 * SR], 0.5, '56k')
    write('vals', tune(WALTZ, 60 / 88, 3, True), 0.72, '96k')
    write('polca', tune(POLKA, 60 / 112, 2, False), 0.62, '96k')
