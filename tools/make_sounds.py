"""Makes every sound and tune in sounds/ from scratch, so none has a license
of its own. Objects are described by how they ring: a table is a set of wooden
tones that die away fast, a card is paper rubbing and slapping, a string is
plucked and left to fade. Needs numpy, scipy and ffmpeg.

    python3 tools/make_sounds.py              everything
    python3 tools/make_sounds.py efecte       all but the tunes and the room
    python3 tools/make_sounds.py musca blid   only these effects
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, istft, sosfilt, stft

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
    """A fingertip on a small plank. Kept above what a phone can't sound."""
    x = silence(0.16)
    put(x, modes([(near(620, 0.05), 1.0, 0.055), (1040, 0.55, 0.035), (1730, 0.25, 0.02)], 0.12, 0.02), 0, 0.5)
    put(x, wood(0.2, 3, 0.15), 0)
    put(x, tick(0.003, 700, 3200), 0, 0.1)
    return x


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


def page():
    """A sheet of old paper turned, heard as if from across the room."""
    x = silence(0.5)
    t = np.linspace(0, 1, int(0.3 * SR))
    put(x, band(noise(0.3), 300, 2200) * np.sin(np.pi * t ** 0.8) ** 2, 0, 0.5)
    put(x, rub(0.26, 900, 4200, 70, 0.45), 0.02, 0.3)
    for _ in range(3):
        put(x, tick(0.0015, 1200, 4500), rng.uniform(0.05, 0.24), rng.uniform(0.03, 0.07))
    return lowpass(x, 4200)


def leaf():
    """The same sheet put away: shorter still."""
    x = silence(0.35)
    put(x, rub(near(0.18, 0.1), 600, 3600, 70, 0.5), 0, 0.4)
    return lowpass(x, 3600)


def door():
    """An old plank door on iron hinges, not quite in a hurry, and its latch.
    A creak is wood catching and letting go, over and over."""
    x = silence(1.15)
    at, swing = 0.07, 0.62
    lean = rng.uniform(0, 3)
    while at < 0.07 + swing:
        t = (at - 0.07) / swing
        # Slower where it starts and where it stops.
        rate = 38 + 62 * np.sin(np.pi * t) + 11 * np.sin(9 * t + lean)
        loud = np.sin(np.pi * t) ** 0.7 * near(1, 0.25)
        up = 1 + 0.16 * t
        put(x, modes([(310 * up, 0.7, 0.03), (545 * up, 1.0, 0.026), (905 * up, 0.55, 0.018), (1480 * up, 0.25, 0.011)], 0.06, 0.02), at, 0.16 * loud)
        at += near(1 / rate, 0.12)
    put(x, lowpass(noise(0.7), 420) * np.sin(np.pi * np.linspace(0, 1, int(0.7 * SR))) ** 2, 0.05, 0.12)
    put(x, tick(0.004, 900, 3200), 0, 0.12)
    put(x, wood(0.35, 5, 0.3), 0.78)
    return lowpass(x, 3400)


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
    'tambal': dict(rings=4.2, dull=0.22, pick=0.08, soft=6800, body=[(150, 0.6), (290, 0.6), (520, 0.4)]),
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
    'Dm': ('D2', ['A3', 'D4', 'F4']), 'C': ('C2', ['C4', 'E4', 'G4']), 'G': ('G2', ['B3', 'D4', 'G4']), 'Em': ('E2', ['B3', 'E4', 'G4']),
    'Am': ('A1', ['A3', 'C4', 'E4']), 'D7': ('D2', ['A3', 'C4', 'F#4']), 'D': ('D2', ['A3', 'D4', 'F#4']), 'A': ('A1', ['A3', 'C#4', 'E4']),
    'A7': ('A1', ['G3', 'C#4', 'E4']), 'E': ('E2', ['B3', 'E4', 'G#4']), 'E7': ('E2', ['B3', 'D4', 'G#4']), 'F': ('F2', ['A3', 'C4', 'F4']), 'G7': ('G2', ['B3', 'D4', 'F4']),
}
FIFTH = {'G': 'D2', 'C': 'G2', 'Em': 'B1', 'Am': 'E2', 'D7': 'A1', 'D': 'A1', 'A': 'E2', 'A7': 'E2', 'E': 'B1', 'E7': 'B1', 'Dm': 'A1', 'F': 'C2', 'G7': 'D2'}

# Tunes of our own, each in the manner of the place somebody comes from. A bar
# is a chord and then the melody as note:beats; ~ is a quick turn on the note.
A1 = 'G B4:.5 D5:.5 G5:.5 D5:.5 | G B5:.5 A5:.5 G5:1 | C E5:.5 G5:.5 E5:.5 C5:.5 | G D5:1 B4:1 | D7 A4:.5 C5:.5 F#5:.5 C5:.5 | D7 E5:.5 D5:.5 C5:1 |'
POLKA = f"""
{A1} G B4:.5 D5:.5 G5:.5 B5:.5 | D7 A5:1 F#5:1
{A1} D7 A5:.5 F#5:.5 E5:.5 F#5:.5 | G G5:1.5 -:.5
Em G5:1 E5:.5 F#5:.5 | Em G5:.5 F#5:.5 E5:1 | Am C5:.5 E5:.5 A5:1 | Am G5:.5 F#5:.5 E5:1 | D7 F#5:1 D5:.5 E5:.5 | D7 F#5:.5 E5:.5 D5:1 | G B4:.5 D5:.5 G5:.5 F#5:.5 | D7 E5:.5 D5:.5 C5:.5 A4:.5
{A1} D7 A5:.5 F#5:.5 E5:.5 F#5:.5 | G G5:1.5 -:.5
"""
# Crisana: quick, with the raised fourth and the lowered seventh.
BIHOR_A = 'D D5:.5 F#5:.5 A5:.5 F#5:.5 | D G#5:.5~ A5:.5 F#5:1 | D D5:.5 F#5:.5 A5:.5 B5:.5 | A7 A5:.75 G5:.25 E5:1~ | G G5:.5 B5:.5 A5:.5 G5:.5 | D F#5:.5 A5:.5 F#5:.5 D5:.5 | A7 E5:.5 F#5:.25 E5:.25 C#5:.5 E5:.5 | D D5:1.5~ -:.5 |'
BIHOR_B = 'D A5:.75 B5:.25 C6:.5 B5:.5 | D A5:.5 G#5:.5 A5:1~ | G B5:.5 A5:.5 G5:.5 B5:.5 | D A5:.5 F#5:.5 D5:1 | C G5:.5 E5:.5 C5:.5 E5:.5 | G D5:.5 G5:.5 B5:1~ | A7 A5:.5 G5:.25 F#5:.25 E5:.5 C#5:.5 | D D5:1.5~ -:.5 |'
# The middle of Transylvania: a walking dance, for a shepherd's flute.
PURTATA = """
Am A4:1 E5:1.5~ D5:.5 C5:1 | G B4:1 D5:1.5 C5:.5 B4:1 | Am C5:.5 D5:.5 E5:1 F#5:.5 E5:.5 D5:1 | Em E5:3~ -:1
C E5:1 G5:1.5 F#5:.5 E5:1 | D D5:1 F#5:1 A5:1.5~ G5:.5 | Am E5:.5 D5:.5 C5:1 B4:.5 C5:.5 B4:1 | Am A4:3~ -:1
Am A5:1.5~ G5:.5 E5:1 F#5:1 | D F#5:.5 G5:.5 A5:2 -:1 | G G5:1 F#5:.5 E5:.5 D5:1 B4:1 | Em E5:2.5~ -:1.5
C C5:1 E5:1 D5:.5 C5:.5 G4:1 | G B4:1 D5:1~ B4:1 G4:1 | Em B4:.5 C5:.5 D5:1 B4:1 G4:1 | Am A4:3~ -:1
"""
# Banat: two reeds, a third apart.
BANAT_A = 'G B4:.5 D5:.5 G5:.5 F#5:.25 E5:.25 | G D5:.5 E5:.25 D5:.25 B4:1 | C C5:.5 E5:.5 G5:.5 E5:.5 | G D5:1~ B4:1 | D7 A4:.5 B4:.25 C5:.25 D5:.5 F#5:.5 | D7 E5:.5 D5:.5 C5:.5 A4:.5 | G B4:.5 C5:.25 B4:.25 A4:.5 B4:.5 | G G4:1.5~ -:.5 |'
BANAT_B = 'Em G5:.5 F#5:.25 E5:.25 B5:1~ | Em A5:.5 G5:.25 F#5:.25 E5:1 | C E5:.5 G5:.5 C6:.5 G5:.5 | G B5:.5 A5:.25 G5:.25 D5:1~ | Am C5:.5 E5:.5 A5:.5 G5:.5 | D7 F#5:.5 A5:.25 F#5:.25 D5:1 | D7 C5:.5 D5:.25 C5:.25 A4:.5 F#4:.5 | G G4:1.5~ -:.5 |'
# Maramures: a fiddle over a strummed zongora, every chord major, and a drum.
MARA_A = 'A A4:.5 C#5:.25 D#5:.25 E5:.5 E5:.5 | A E5:.5~ F#5:.25 E5:.25 D#5:.5 C#5:.5 | D D5:.5 F#5:.5 A5:.5 F#5:.5 | A E5:1~ C#5:1 | A C#5:.5 D#5:.25 E5:.25 F#5:.5 E5:.5 | G D5:.5 B4:.5 G4:.5 B4:.5 | E B4:.5 C#5:.25 B4:.25 G#4:.5 B4:.5 | A A4:1 A4:.5 -:.5 |'
MARA_B = 'A A5:.5 G5:.25 A5:.25 E5:.5 A5:.5 | A A5:.5~ B5:.25 A5:.25 G5:.5 E5:.5 | D F#5:.5 A5:.5 F#5:.5 D5:.5 | A E5:.5 D#5:.25 C#5:.25 E5:1~ | G D5:.5 G5:.5 F#5:.25 E5:.25 D5:.5 | D D5:.5 F#5:.25 E5:.25 D5:.5 A4:.5 | E B4:.5 D5:.25 C#5:.25 B4:.5 G#4:.5 | A A4:1 A4:.5 -:.5 |'
# The Saxons of Sibiu: a landler on the zither.
LAND_A = 'C G4:1 C5:1 E5:1 | C G5:2 E5:1 | G7 F5:1 D5:1 B4:1 | G D5:2 G4:1 | G G4:1 B4:1 D5:1 | G7 F5:2 D5:1 | C E5:1 G5:1 E5:1 | C C5:2 -:1 |'
LAND_B = 'F A5:1 F5:1 C5:1 | F A5:2 G5:1 | C G5:1 E5:1 C5:1 | C E5:3 | G7 D5:1 F5:1 B5:1 | G A5:1 G5:1 F5:1 | C E5:1 D5:.5 E5:.5 G5:1 | C C5:2 -:1 |'
# Harghita: a csardas on the cimbalom, slow and then fast.
LASSU = """
Am A4:1 C5:.5 E5:1.5 D#5:.5 E5:.5 | Am A5:1.5 G#5:.5 E5:2 | Dm F5:1 E5:.5 D5:1.5 C5:1 | Am E5:3 -:1
Dm D5:1 F5:.5 A5:1.5 G#5:1 | Am A5:1 E5:.5 C5:1.5 A4:1 | E7 B4:1 D5:.5 C5:1.5 B4:1 | Am A4:3 -:1
"""
FRISS = """
Am A4:.5 B4:.5 C5:.5 D#5:.5 E5:1 E5:1 | Dm F5:.5 E5:.5 D5:.5 F5:.5 E5:1 C5:1 | Am A5:.5 G#5:.5 A5:.5 E5:.5 C5:1 E5:1 | E7 G#5:.5 E5:.5 D5:.5 B4:.5 G#4:1 B4:1
Am C5:.5 E5:.5 A5:.5 E5:.5 C5:1 A4:1 | Dm D5:.5 F5:.5 A5:.5 F5:.5 D5:1 F5:1 | E7 E5:.5 D5:.5 C5:.5 B4:.5 G#4:.5 B4:.5 D5:1 | Am A4:1 E5:1 A4:1 -:1
"""


def bars(text):
    for bar in text.replace('\n', '|').split('|'):
        if bar.split():
            chord, *melody = bar.split()
            yield chord, [(m.split(':')[0], float(m.split(':')[1].rstrip('~')), m.endswith('~')) for m in melody]


# Instruments that hold a note. partials(k, hz) says how loud each harmonic is.
def near_peak(f, centre, wide):
    return np.exp(-((np.log2(f / centre) / wide) ** 2))


def violin(k, f):
    body = 0.25 + near_peak(f, 285, 0.25) + 0.9 * near_peak(f, 460, 0.3) + 0.7 * near_peak(f, 1100, 0.6) + 0.55 * near_peak(f, 2700, 0.45)
    return body / k * np.exp(-f / 5200)


def flute(k, f):
    return {1: 1.0, 2: 0.32, 3: 0.16, 4: 0.05, 5: 0.03}.get(k, 0) * np.exp(-f / 6000)


def reed(k, f):
    return (1.0 if k % 2 else 0.38) / k ** 0.85 * (0.5 + near_peak(f, 1250, 0.7)) * np.exp(-f / 4200)


HELD = {
    # how each harmonic goes, how fast it speaks, the shake, and the breath or bow
    'vioara': (violin, 0.035, 5.6, 0.0045, (1500, 6500, 0.016)),
    'fluier': (flute, 0.045, 4.8, 0.0055, (900, 5200, 0.05)),
    'taragot': (reed, 0.028, 5.2, 0.0035, (1200, 5000, 0.012)),
}


def hold(freq, seconds, kind, velocity=0.8, before=None):
    partials, speaks, rate, depth, (low, high, air) = HELD[kind]
    n = int((seconds + 0.06) * SR)
    t = np.arange(n) / SR
    wander = lowpass(rng.standard_normal(n), 7) * 0.02
    shake = 1 + depth * np.sin(2 * np.pi * near(rate, 0.05) * t + rng.uniform(0, 6)) * np.clip((t - 0.14) / 0.25, 0, 1) + np.clip(wander, -0.004, 0.004)
    if before:  # slides into it a little, as a finger does
        shake = shake * (before / freq) ** (0.35 * np.exp(-t / 0.013))
    pitch = freq * shake
    phase = 2 * np.pi * np.cumsum(pitch) / SR
    x = np.zeros(n)
    for k in range(1, 26):
        if freq * k > 9500:
            break
        x += partials(k, pitch * k) * np.sin(k * phase + k * k * 0.7)
    x /= np.abs(x).max() + 1e-9
    x += band(rng.standard_normal(n), low, high) * air * (1 + 1.6 * np.exp(-t / 0.05))
    swell = 1 - np.exp(-t / speaks)
    swell *= 0.82 + 0.18 * np.sin(np.pi * np.clip(t / seconds, 0, 1))
    out = np.clip((seconds + 0.06 - t) / 0.07, 0, 1)
    return velocity * x * swell * out


def hammered(freq, seconds, velocity):
    """A cimbalom: two or three strings to a note, never quite together."""
    x = pluck(freq, seconds, 'tambal', velocity) * 0.6
    x += pluck(freq * 1.0016, seconds, 'tambal', velocity) * 0.5
    return x


def drum(velocity=0.7):
    t = np.arange(int(0.3 * SR)) / SR
    skin = np.sin(2 * np.pi * (74 * t + 5 * (1 - np.exp(-t / 0.03)))) * np.exp(-t / 0.075)
    return velocity * (skin + lowpass(rng.standard_normal(len(t)), 900) * np.exp(-t / 0.012) * 0.4)


def play_part(lead, track, note, long, at, velocity, beat, turn, before):
    """One note of the melody, on whatever the melody's played on."""
    f = hz(note)
    if lead in HELD:
        if turn and long * beat > 0.2:
            quick = 0.062
            put(track, hold(f, quick, lead, velocity * 0.9, before), at)
            put(track, hold(f * 2 ** (2 / 12), quick, lead, velocity * 0.75), at + quick)
            put(track, hold(f, long * beat - 2 * quick - 0.02, lead, velocity), at + 2 * quick)
        else:
            put(track, hold(f, long * beat - 0.02, lead, velocity, before), at)
        return
    if lead == 'tambal':
        if long * beat > 0.62:  # long notes are kept alive with quick strokes
            strokes = int(long * beat / 0.085)
            for i in range(strokes):
                put(track, hammered(f if i % 2 == 0 else f / 2, 0.7, velocity * (0.55 + 0.3 * np.sin(np.pi * i / strokes))), at + i * 0.085 + rng.uniform(0, 0.008))
        else:
            put(track, hammered(f, long * beat * 1.8 + 0.4, velocity), at)
        return
    if lead == 'titera':
        put(track, pluck(f, long * beat * 1.7 + 0.7, 'cobza', velocity * 0.65), at)
        put(track, pluck(f / 2, long * beat * 1.7 + 0.7, 'chitara', velocity * 0.4), at + 0.012)
        return
    put(track, pluck(f, min(long * beat * 1.7 + 0.4, 3), lead, velocity), at)


def tune(sections, mix, wet=0.2):
    """sections: (bars, beats a minute, beats in a bar, manner, lead). Bass,
    chords and melody; nobody is quite on time."""
    total = sum(len(list(bars(text))) * beats * 60 / speed for text, speed, beats, _, _ in sections)
    tracks = {name: silence(total + 3.5) for name in ('bas', 'acorduri', 'melodie', 'doba')}
    late = lambda by=0.009: max(0, rng.normal(0.011, by))
    start = 0.0
    for text, speed, beats, manner, lead in sections:
        beat = 60 / speed
        before = None
        for i, (chord, melody) in enumerate(bars(text)):
            at = start + i * beats * beat
            low, high = CHORDS[chord]
            chords = tracks['acorduri']

            def strum(when, long, loud, spread=0.007, up=False):
                for k, note in enumerate(high[::-1] if up else high):
                    put(chords, pluck(hz(note), long, 'chitara', near(loud, 0.15)), when + k * spread + late(0.006))

            if manner == 'vals':
                put(tracks['bas'], pluck(hz(low if i % 2 == 0 else FIFTH[chord]), beats * beat, 'bas', near(0.85, 0.1)), at + late())
                strum(at + beat, beat * 1.1, 0.36)
                strum(at + 2 * beat, beat * 1.0, 0.3)
            elif manner == 'rar':  # slow walking: a rolled chord on every other beat
                for b in range(0, beats, 2):
                    put(tracks['bas'], pluck(hz(low if b == 0 else FIFTH[chord]), beat * 2, 'bas', near(0.8, 0.1)), at + b * beat + late())
                    strum(at + (b + 1) * beat, beat * 1.7, 0.4, 0.03)
            elif manner == 'duvo':  # slow csardas: pairs of strokes that lean on each other
                for b in range(beats):
                    if b % 2 == 0:
                        put(tracks['bas'], pluck(hz(low if b == 0 else FIFTH[chord]), beat * 2, 'bas', near(0.8, 0.1)), at + b * beat + late())
                    strum(at + b * beat, beat * 0.6, 0.24, 0.012)
                    strum(at + (b + 0.5) * beat, beat * 0.9, 0.38, 0.012)
            elif manner == 'zongora':
                for b in range(beats):
                    put(tracks['doba'], drum(near(0.75, 0.1)), at + b * beat + late(0.004))
                    put(tracks['doba'], band(noise(0.05), 2500, 8000) * np.exp(-np.arange(int(0.05 * SR)) / 500) * 0.12, at + (b + 0.5) * beat + late(0.004))
                    put(chords, pluck(hz(low) * 2, beat, 'chitara', near(0.45, 0.1)), at + b * beat + late(0.004))
                    strum(at + b * beat, beat * 0.45, 0.42, 0.006)
                    strum(at + (b + 0.5) * beat, beat * 0.45, 0.52, 0.006)
                    strum(at + (b + 0.75) * beat, beat * 0.3, 0.26, 0.005, True)
            else:
                for b in range(beats):
                    put(tracks['bas'], pluck(hz(low if b % 2 == 0 else FIFTH[chord]), beat, 'bas', near(0.8, 0.1)), at + b * beat + late(0.006))
                    strum(at + (b + 0.5) * beat, beat * 0.42, 0.42)
            b = 0
            for note, long, turn in melody:
                if note != '-':
                    velocity = near(0.85 if b == 0 else 0.7, 0.08)
                    play_part(lead, tracks['melodie'], note, long, at + b * beat + late(0.006), velocity, beat, turn, before)
                    if lead == 'taragot':  # the second player, a third or so below
                        chosen = [n for n in high for n in (n, n[:-1] + str(int(n[-1]) + 1)) if hz(n) < hz(note) * 0.92]
                        second = max(chosen, key=hz) if chosen else high[0]
                        put(tracks['melodie'], hold(hz(second), long * beat - 0.02, lead, velocity * 0.42), at + b * beat + late())
                    before = hz(note)
                else:
                    before = None
                b += long
        start += len(list(bars(text))) * beats * beat
    n = int(total * SR)
    # The end rings on into the beginning, so it comes round without a seam.
    round_ = lambda x: x[:n] + np.pad(x[n:], (0, n - (len(x) - n)))
    left, right = np.zeros(n), np.zeros(n)
    pans = {'bas': 0.0, 'acorduri': -0.35, 'melodie': 0.2, 'doba': 0.1}
    for name, gain in mix.items():
        x = round_(tracks[name]) * gain
        left += x * np.sqrt((1 - pans[name]) / 2)
        right += x * np.sqrt((1 + pans[name]) / 2)
    out = []
    for x in (left, right):
        hall = np.pad(small_room(1.1, 2900), (int(0.018 * SR), 0))
        back = fftconvolve(x, hall)
        out.append(lowpass(x + wet * (back[:n] + np.pad(back[n:2 * n], (0, max(0, n - len(back[n:2 * n]))))), 7500, 1))
    return np.stack(out, 1)


TUNES = {
    'polca': ([(POLKA, 112, 2, 'iute', 'cobza')], dict(bas=0.62, acorduri=0.5, melodie=0.8)),
    'crisana': ([(BIHOR_A * 2 + BIHOR_B * 2, 126, 2, 'iute', 'vioara')], dict(bas=0.62, acorduri=0.5, melodie=0.42)),
    'ardeal': ([(PURTATA, 96, 4, 'rar', 'fluier')], dict(bas=0.6, acorduri=0.55, melodie=0.42)),
    'banat': ([(BANAT_A * 2 + BANAT_B * 2, 108, 2, 'iute', 'taragot')], dict(bas=0.62, acorduri=0.5, melodie=0.4)),
    'maramures': ([(MARA_A * 2 + MARA_B * 2, 136, 2, 'zongora', 'vioara')], dict(acorduri=0.55, melodie=0.42, doba=0.4)),
    'sibiu': ([((LAND_A + LAND_A + LAND_B + LAND_A), 128, 3, 'vals', 'titera')], dict(bas=0.6, acorduri=0.45, melodie=0.9)),
    'harghita': ([(LASSU, 84, 4, 'duvo', 'tambal'), (FRISS, 138, 4, 'iute', 'tambal'), (FRISS, 152, 4, 'iute', 'tambal')], dict(bas=0.6, acorduri=0.42, melodie=0.7)),
}


# The same tunes with somebody else in front, for the second time round.
OTHERS = {
    'crisana':('taragot',dict(bas=0,acorduri=.5,melodie=.36)),
    'ardeal':('vioara',dict(bas=.35,acorduri=.5,melodie=.4)),
    'banat':('vioara',dict(bas=0,acorduri=.5,melodie=.42)),
    'maramures':('fluier',dict(acorduri=.3,melodie=.45,doba=.45)),
    'sibiu':('vioara',dict(bas=.6,acorduri=.4,melodie=.36)),
    'harghita':('vioara',dict(bas=.6,acorduri=.4,melodie=.4)),
    'polca':('taragot',dict(bas=.62,acorduri=.4,melodie=.36)),
}
for name, (lead, mix) in OTHERS.items():
    TUNES[f'{name}-alt'] = ([(text, speed, beats, manner, lead) for text, speed, beats, manner, _ in TUNES[name][0]], mix)
# And a slow one of each place.
TUNES |= {
'crisana-rar':([("""D A4:1 D5:1.5~ E5:.5 F#5:1 | D G#5:.5 A5:2.5~ -:1 | G B5:1 A5:.5 G5:.5 F#5:1 G5:1 | D F#5:3~ -:1
C G5:1 E5:1.5 D5:.5 C5:1 | G D5:1 G5:1.5~ F#5:.5 E5:1 | A7 E5:.5 F#5:.5 E5:.5 D5:.5 C#5:1 E5:1 | D D5:3~ -:1
D A5:1.5~ B5:.5 C6:1 B5:1 | D A5:1 G#5:.5 A5:.5 F#5:2~ | G G5:.5 A5:.5 B5:1 A5:1 G5:1 | D F#5:3 -:1
C E5:1 G5:1.5 F#5:.5 E5:1 | G D5:2~ B4:1 D5:1 | A7 C#5:.5 D5:.5 E5:1.5 D5:.5 C#5:1 | D D5:3~ -:1""",76,4,'rar','vioara')],dict(bas=.55,acorduri=.5,melodie=.4)),
'ardeal-rar':([("""Dm D5:1.5 E5:.5 F5:1 E5:.5 D5:.5 | Am C5:1 E5:2~ -:1 | Dm F5:1 A5:1.5~ G5:.5 F5:1 | C E5:3~ -:1
F A5:1 G5:.5 F5:.5 C5:1 F5:1 | C G5:1.5 F5:.5 E5:1 C5:1 | Am E5:.5 D5:.5 C5:1 A4:1 C5:1 | Dm D5:3~ -:1
G B4:1 D5:1 G5:1.5~ F5:.5 | Dm F5:1 E5:.5 D5:.5 A4:2 | F C5:1 F5:1 A5:1.5 G5:.5 | C G5:3~ -:1
Dm A5:1 F5:1 D5:1 F5:1 | Am E5:1.5~ D5:.5 C5:1 A4:1 | C G4:1 C5:1 E5:1 C5:1 | Dm D5:3~ -:1""",72,4,'rar','fluier')],dict(bas=.5,acorduri=.5,melodie=.42)),
'banat-rar':([("""G D5:1 B4:.5 D5:.5 | C E5:1.5~ C5:.5 | G D5:.5 C5:.5 B4:.5 A4:.5 | D7 A4:1.5~ -:.5 | Em G5:1 F#5:.5 E5:.5 | Am C5:.5 E5:.5 A5:1~ | D7 F#5:.5 E5:.5 D5:.5 C5:.5 | G B4:1.5~ -:.5
C G5:1 E5:.5 G5:.5 | G D5:1.5~ B4:.5 | Am C5:.5 B4:.5 A4:.5 C5:.5 | Em E5:1.5~ -:.5 | C E5:.5 G5:.5 C6:1~ | G B5:.5 A5:.5 G5:.5 D5:.5 | D7 F#5:.5 A4:.5 C5:.5 F#4:.5 | G G4:1.5~ -:.5
"""*2,76,2,'iute','taragot')],dict(bas=.55,acorduri=.4,melodie=.36)),
'maramures-rar':([("""A C#5:1 E5:1.5~ D#5:.5 C#5:1 | D F#5:1 A5:1.5~ F#5:.5 E5:1 | A E5:1 C#5:1 A4:1 C#5:1 | E B4:3~ -:1
G D5:1 B4:1 G4:1 B4:1 | D A4:1 D5:1.5~ E5:.5 F#5:1 | E E5:.5 D5:.5 B4:1 G#4:1 B4:1 | A A4:3~ -:1
A A5:1.5~ G5:.5 E5:2 | D F#5:1 E5:.5 D5:.5 A4:2 | G B4:1 D5:1 G5:1.5 F#5:.5 | A E5:3~ -:1
D D5:1 F#5:1 A5:1 F#5:1 | A E5:1.5~ D#5:.5 C#5:2 | E B4:1 D5:1 C#5:.5 B4:.5 G#4:1 | A A4:3~ -:1""",80,4,'rar','vioara')],dict(bas=.45,acorduri=.55,melodie=.4)),
'sibiu-rar':([((lambda a, b: a + a + b + a)("""G B4:1 D5:1 G5:1 | G F#5:1 G5:2 | C E5:1 G5:1 E5:1 | G D5:3 | Am C5:1 E5:1 A5:1 | D7 F#5:2 E5:1 | D7 D5:1 C5:1 A4:1 | G B4:2 -:1
""","""C E5:1 C5:1 G4:1 | C C5:1 E5:2 | G D5:1 B4:1 G4:1 | Em B4:3 | Am A4:1 C5:1 E5:1 | D7 F#5:1 A5:2 | D7 C5:1 B4:1 A4:1 | G G4:2 -:1
"""),100,3,'vals','titera')],dict(bas=.55,acorduri=.4,melodie=.9)),
'harghita-rar':([("""Am E5:1.5 D5:.5 C5:1 B4:1 | E B4:1 E5:2~ -:1 | Dm F5:1.5 E5:.5 D5:1 C5:1 | Am C5:1 A4:2 -:1
F A5:1.5 G5:.5 F5:1 C5:1 | C E5:1 G5:2~ -:1 | E7 G#4:1 B4:.5 D5:.5 C5:1 B4:1 | Am A4:3~ -:1
Dm D5:1 F5:1 A5:1.5~ G#5:.5 | Am A5:1 E5:2 -:1 | G G5:1 F5:.5 E5:.5 D5:1 B4:1 | C C5:3 -:1
Dm F5:1 D5:1 A4:1 D5:1 | Am E5:1.5~ D#5:.5 E5:1 C5:1 | E7 B4:1 G#4:1 B4:.5 D5:.5 B4:1 | Am A4:3~ -:1""",72,4,'duvo','vioara')],dict(bas=.55,acorduri=.36,melodie=.4)),
'polca-rar':([("""C G4:1 E5:1 C5:1 | C E5:2 G5:1 | F A5:1 G5:1 F5:1 | C E5:3 | G7 D5:1 F5:1 D5:1 | G7 B4:2 D5:1 | C C5:1 E5:1 G5:1 | G7 F5:2 -:1
C G5:1 E5:1 C5:1 | C G4:2 C5:1 | F F5:1 A5:1 F5:1 | Dm D5:3 | G7 F5:1 D5:1 B4:1 | G7 G4:1 B4:1 D5:1 | C C5:1 E5:1 C5:1 | C C5:2 -:1
"""*2,132,3,'vals','cobza')],dict(bas=.6,acorduri=.45,melodie=.8)),
}


# ---------- the room

def loop(x, seconds):
    """Ends where it began."""
    n = int(seconds * SR)
    extra = len(x) - n
    fade = np.linspace(0, 1, extra)
    x = x.copy()
    x[:extra] = x[:extra] * np.sqrt(fade) + x[n:] * np.sqrt(1 - fade)
    return x[:n]


def fairground(seconds=17):
    """People talking all round, none of them near enough to be understood."""
    n = seconds + 2
    x = silence(n)
    vowels = [(690, 1200), (480, 1750), (320, 2100), (500, 900), (340, 780)]
    for _ in range(16):
        pitch = rng.choice([near(118, 0.14), near(205, 0.14)])
        far, at = rng.uniform(0.25, 1), rng.uniform(0, 1.5)
        while at < n - 1:
            for _ in range(rng.integers(3, 12)):  # a few syllables, then a breath
                long = rng.uniform(0.09, 0.24)
                if at + long > n - 0.2:
                    break
                t = np.arange(int(long * SR)) / SR
                own = near(pitch, 0.09)
                push = np.exp(-7 * ((own * (1 + rng.uniform(-0.15, 0.1) * t / long) * t) % 1)) - 0.14 + rng.normal(0, 0.05, len(t))
                a, b = vowels[rng.integers(len(vowels))]
                said = band(push, a * 0.75, a * 1.3) + 0.45 * band(push, b * 0.8, b * 1.2)
                put(x, said * np.hanning(len(t)) ** 0.6, at, far * rng.uniform(0.5, 1))
                at += long * rng.uniform(0.85, 1.15)
            at += rng.exponential(1.1) + 0.2
    x = lowpass(in_room(x, 0.9, 1.2)[:n * SR], 1700)
    return loop(x / np.abs(x).max(), seconds)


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


def musca():
    """A bite of something crisp, and two chews."""
    x = silence(0.75)
    for start, n, g in ((0, 14, 1.0), (0.24, 7, 0.4), (0.43, 6, 0.3)):
        for d in np.sort(rng.uniform(0, 0.085, n)):
            put(x, tick(rng.uniform(0.002, 0.007), 500, near(4200, 0.3)), start + d, g * rng.uniform(0.4, 1))
        put(x, lowpass(noise(0.09), 500) * np.hanning(int(0.09 * SR)), start, 0.8 * g)
    return x


def toarna():
    """Poured from a narrow neck: bubbles, each a little higher as the glass fills."""
    x = silence(1.15)
    at = 0.03
    while at < 0.95:
        f = 420 + 620 * at + rng.uniform(-70, 70)
        n = int(near(0.045, 0.3) * SR)
        t = np.arange(n) / SR
        put(x, np.sin(2 * np.pi * (f * t + 1500 * t ** 2)) * np.exp(-t / 0.014), at, rng.uniform(0.25, 0.6))
        at += near(0.042, 0.45)
    wash = band(noise(1.0), 900, 4200) * np.hanning(SR)[:SR]
    put(x, wash, 0.02, 0.05)
    return x


def sorbi():
    """One gulp, and the glass set down again."""
    x = silence(0.95)
    for d, f in ((0.05, 210), (0.13, 160)):
        t = np.arange(int(0.09 * SR)) / SR
        put(x, np.sin(2 * np.pi * (f * t + 900 * t ** 2)) * np.hanning(len(t)), d, 0.8)
    put(x, band(noise(0.12), 500, 2600) * np.hanning(int(0.12 * SR)), 0, 0.12)
    put(x, modes(GLASS, 0.25), 0.62, 0.12)
    put(x, wood(0.5, 1.6, 0.3), 0.62)
    return x


def blid():
    """A glazed plate, rung with a finger. Played at other speeds for other notes."""
    x = silence(1.3)
    put(x, modes([(784, 1.0, 1.0), (1571, 0.28, 0.5), (2320, 0.3, 0.34), (3890, 0.14, 0.16), (5210, 0.07, 0.09)], 1.25, 0.001), 0)
    put(x, tick(0.003, 700, 4000), 0, 0.25)
    return x


def ou():
    """Two eggs knocked together."""
    x = silence(0.4)
    put(x, modes([(1050, 0.8, 0.04), (1890, 0.6, 0.03), (3300, 0.3, 0.018)], 0.1), 0)
    for d in np.sort(rng.uniform(0.004, 0.07, 6)):
        put(x, tick(0.002, 1500, 7000), d, rng.uniform(0.15, 0.4))
    return x


def fitil():
    """The wick turned down, or up: a small brass wheel."""
    x = silence(0.4)
    for i in range(5):
        put(x, modes([(2900, 0.4, 0.02), (4700, 0.3, 0.012)], 0.05, 0.1), i * near(0.032, 0.2), 0.5)
    put(x, lowpass(noise(0.16), 700) * np.hanning(int(0.16 * SR)), 0.16, 0.5)
    return x


# Our own tune, in the manner of the lads who go carolling with a drum in Bihor
# and Hunedoara: short lines sung together, one note to a syllable, most of them
# short-long-short, with the raised fourth, the lowered seventh and the last
# line, which comes twice, falling to the end.
COLINDA = """
D D5:.5 E5:.5 F#5:.5 F#5:.5 | D G#5:.5 A5:1 F#5:.5 | D A5:.5 A5:.5 G#5:.5 F#5:.5 | D E5:.5 F#5:1.5
G B5:.5 B5:.5 A5:.5 G5:.5 | D F#5:.5 A5:1 F#5:.5 | C G5:.5 E5:.5 D5:.5 C5:.5 | D D5:.5 D5:1.5
G B5:.5 B5:.5 A5:.5 G5:.5 | D F#5:.5 A5:1 F#5:.5 | C G5:.5 E5:.5 D5:.5 C5:.5 | D D5:.5 D5:1.5
"""


def sung(loud, wide):
    """A man's throat on a vowel, by where the mouth rings: (hz, how much)."""
    def partials(k, f):
        return sum(g * near_peak(f, c, wide) for c, g in loud) / k ** 0.5 + 0.05 / k
    return partials


HELD['cor-a'] = (sung([(680, 1.0), (1120, 0.6), (2600, 0.28)], 0.26), 0.05, 5.0, 0.003, (1500, 5000, 0.012))
HELD['cor-o'] = (sung([(470, 1.0), (860, 0.55), (2500, 0.2)], 0.26), 0.05, 5.0, 0.003, (1500, 5000, 0.01))


def struck(table, seconds, blow=2.0, weight=0.5):
    """Metal with some weight that's hit by metal. Every tone is really two, a
    hair apart, so it beats as it fades; the blow itself is a dull knock below
    them and a short clash above. blow: milliseconds of contact."""
    t = np.arange(int(seconds * SR)) / SR
    out = np.zeros_like(t)
    for freq, gain, fade in table:
        f, g, d = near(freq, 0.006), near(gain, 0.2), near(fade, 0.12)
        for part, share in ((1 - 0.0022, 0.6), (1 + 0.0031, 0.4)):
            out += g * share * np.exp(-6.9 * t / d) * np.sin(2 * np.pi * f * part * t + rng.uniform(0, 6.28))
    n = max(3, int(blow / 1000 * SR))
    touch = np.hanning(n + 2)[1:-1]
    out = fftconvolve(out, touch / touch.sum())[:len(t)]
    low = table[0][0]
    knock = np.sin(2 * np.pi * low * 0.47 * t) * np.exp(-t / 0.018) + 0.6 * band(noise(seconds), low * 0.4, low * 1.2) * np.exp(-t / 0.012)
    clash = band(noise(seconds), 1800, 5200) * np.exp(-t / 0.0035)
    return out / np.abs(out).max() + weight * knock / np.abs(knock).max() + 0.12 * clash


# Round brass bells, from the size of a cherry to that of a plum. The second tone
# is the loudest, and there's no knock below: with one they sound like drums.
def zurgalau(size=1.0, force=1.0):
    f = 1750 / size
    t = np.arange(int(0.8 * SR)) / SR
    out = np.zeros_like(t)
    for tone, gain, fade in ((1, 0.8, 0.5), (1.49, 1.0, 0.42), (2.27, 0.6, 0.26), (3.21, 0.32, 0.15), (4.4, 0.14, 0.07)):
        own = near(f * tone, 0.006)
        for off, share in ((0.9982, 0.6), (1.0024, 0.4)):
            out += gain * share * np.exp(-6.9 * t / (fade * size ** 0.5)) * np.sin(2 * np.pi * own * off * t + rng.uniform(0, 6.28))
    out[:22] *= np.linspace(0, 1, 22)
    return force * (out + 0.25 * band(noise(0.8), 2500, 7000) * np.exp(-t / 0.002))


def bells(force=1.0):
    """Zurgalai: a strap of them, given one shake. In each a pebble of iron falls
    against the wall, then rolls and knocks a few times more."""
    x = silence(1.0)
    for size in (0.8, 0.9, 1.0, 1.15, 1.3, 1.5):
        at = 0.002 + rng.uniform(0, 0.03)
        hit = near(force, 0.3)
        for _ in range(4):
            put(x, zurgalau(near(size, 0.02), hit), at, 0.25)
            at += rng.uniform(0.025, 0.07)
            hit *= rng.uniform(0.4, 0.65)
    return x


def colinda():
    """Carol singers at the door: bells, a drum, five lads and a flute with them."""
    beat = 60 / 112
    melody = list(bars(COLINDA))
    lead_in = 4 * beat
    x = silence(lead_in + (len(melody) * 2 + 1) * beat + 1.0)
    for i in range((len(melody) * 2 + 4) * 2):  # eighths
        at, strong = 0.03 + i * beat / 2, i % 2 == 0
        put(x, bells(near(1.0 if strong else 0.45, 0.2)), at + max(0, rng.normal(0.006, 0.006)), 0.07 * min(1, 0.4 + i / 10))
        # tum, ta-ta: a stroke on the first beat and two quick ones on the second
        if i >= 4 and i % 4 != 1:
            put(x, drum(near(1.0 if i % 4 == 0 else 0.55, 0.08)), at, 0.55)
            put(x, band(noise(0.06), 1200, 4200) * np.exp(-np.arange(int(0.06 * SR)) / 420), at, 0.05)
    before = None
    for i, (_, notes) in enumerate(melody):
        at = 0.03 + lead_in + i * 2 * beat
        for j, (note, long, _) in enumerate(notes):
            f, d = hz(note), long * beat
            put(x, hold(f, d - 0.02, 'fluier', 0.8, before), at, 0.17)
            for _ in range(5):  # each a little off the others, in time and in tune
                put(x, hold(f / 2 * 2 ** (rng.normal(0, 9) / 1200), d - 0.05, 'cor-a' if (i + j) % 3 else 'cor-o', near(0.8, 0.15), before and before / 2), at + abs(rng.normal(0, 0.014)), 0.15)
            put(x, hold(f / 4, d - 0.05, 'cor-o', 0.8), at, 0.12)
            before = f
            at += d
    return x


def voice(points, seconds, formants, rough=0.0):
    """An animal's throat: a buzz that slides through points (when, hz), shaped
    by where the beak or the mouth rings (hz, width, how strong)."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    f = np.interp(t, *zip(*points)) * (1 + rough * lowpass(rng.normal(0, 1, n), 60) * 6)
    phase = np.cumsum(f) / SR
    buzz = 2 * (phase % 1) - 1 + 0.12 * rng.normal(0, 1, n)
    return sum(g * band(buzz, c - w, c + w) for c, w, g in formants)


def cotcodac():
    """A hen that was disturbed: cot, cot, cot, codaaac."""
    x = silence(1.9)
    beak = [(1050, 260, 1.0), (2300, 500, 0.7), (3600, 600, 0.25)]
    at = 0.02
    for _ in range(3):
        d = near(0.09, 0.15)
        put(x, voice([(0, 420), (d * .4, 520), (d, 330)], d, beak, 0.02) * np.hanning(int(d * SR)) ** 0.6, at, 0.55)
        at += near(0.21, 0.1)
    d = 0.52
    env = np.interp(np.arange(int(d * SR)) / SR, [0, 0.03, 0.12, 0.4, d], [0, 0.6, 1, 0.75, 0])
    put(x, voice([(0, 430), (0.1, 760), (0.3, 700), (d, 420)], d, beak, 0.03) * env, at, 1)
    return x


def gagait():
    """Three geese that have something to say."""
    x = silence(1.7)
    for at, high in ((0.02, 1), (0.36, 1.12), (0.62, 0.94), (1.02, 1.06)):
        d = near(0.24, 0.1)
        env = np.interp(np.arange(int(d * SR)) / SR, [0, 0.02, d * .7, d], [0, 1, 0.8, 0])
        put(x, voice([(0, 380 * high), (d * .3, 520 * high), (d, 400 * high)], d, [(900, 220, 1), (1750, 320, 0.8), (3000, 500, 0.3)], 0.05) * env, at, 0.8)
    return x


def bark(seconds, pitch, size=1.0, growl=0.4):
    """One bark. The mouth is flung open and what ends it is the breath, not the
    lips: closing it slowly makes a person who says "bau". Two folds a little
    apart, of which every other push is weaker, and air tearing through."""
    n = int(seconds * SR)
    t = np.linspace(0, 1, n)
    f = pitch * np.interp(t, [0, 0.07, 0.22, 0.55, 1], [0.72, 1.1, 1.24, 0.98, 0.6]) * (1 + 0.6 * lowpass(rng.normal(0, 1, n), 80))
    phase = np.cumsum(f) / SR
    folds = lambda p: np.exp(-11 * (p % 1)) - 0.09
    rasp = growl * np.interp(t, [0, 0.15, 0.5, 1], [0.6, 1, 0.9, 0.5])
    voice_ = (folds(phase) * (1 + rasp * np.cos(np.pi * np.floor(phase))) + 0.45 * folds(phase * 1.017 + 0.3)) * (1 + 3.4 * growl * lowpass(rng.normal(0, 1, n), 200))
    breath = highpass(rng.normal(0, 1, n), 400) * (0.16 + 0.84 * np.exp(-5 * (phase % 1))) * np.interp(t, [0, 0.05, 0.2, 0.6, 1], [1.4, 1, 0.65, 0.7, 1.1]) * 0.42
    long = 1024
    hz_, when, S = stft(voice_ + breath, SR, nperseg=long, noverlap=long * 7 // 8)
    u = np.clip(when / seconds, 0, 1)
    mouth = np.full((len(hz_), len(u)), 0.02)
    for moves, wide, loud in (((310, 350, 340, 320), 120, 0.3), ((510, 730, 700, 580), 210, 1.0), ((1030, 1340, 1300, 1160), 280, 0.9), ((2350, 2600, 2550, 2450), 420, 0.42), ((3500, 3750, 3700, 3600), 520, 0.2)):
        at = np.interp(u, [0, 0.1, 0.5, 1], moves) / size
        mouth += loud * np.interp(u, [0, 0.08, 0.5, 1], [0.6, 1, 0.9, 0.55]) / (1 + ((hz_[:, None] - at) / wide) ** 2) ** 1.5
    x = istft(S * mouth, SR, nperseg=long, noverlap=long * 7 // 8)[1]
    x = np.pad(x, (0, max(0, n - len(x))))[:n]
    x = np.tanh(1.7 * x / np.abs(x).max()) * np.interp(t, [0, 0.03, 0.14, 0.42, 0.7, 1], [0, 0.85, 1, 0.68, 0.24, 0])
    start = int(0.03 * SR)
    x[:start] += 0.16 * band(noise(0.03), 900, 4500)[:start] * np.exp(-np.arange(start) / (0.006 * SR))
    return x


def latrat():
    """A yard dog that heard somebody at the gate: ham, ham! ... ham!"""
    x = silence(1.8)
    size = near(1.02, 0.03)
    for at, long, pitch, g, growl in ((0.02, 0.17, 258, 0.82, 0.35), (near(0.35, 0.05), 0.2, 288, 1, 0.55), (near(1.02, 0.08), 0.215, 268, 0.95, 0.45)):
        put(x, bark(near(long, 0.06), near(pitch / size, 0.03), size, growl), at, g)
    # The walls of the yard answer, one after the other.
    walls = silence(0.5)
    t = np.arange(len(walls)) / SR
    for at, g in ((0.013, 0.5), (0.021, -0.35), (0.034, 0.4), (0.058, 0.33), (0.083, -0.26), (0.121, 0.2)):
        walls[int(at * SR)] += g
    walls = fftconvolve(walls, np.hanning(9) / 4)[:len(t)] + 0.045 * lowpass(noise(0.5), 3500) * np.exp(-t / 0.11) * (t > 0.03)
    return np.concatenate([x, silence(0.5)]) + 0.3 * np.pad(fftconvolve(x, walls), (0, 1))[:len(x) + len(walls)]


def talanga():
    """A bell of beaten iron on a neck, at a walk: the clapper falls to one side
    with its weight, then only touches the other."""
    x = silence(2.9)
    at = 0.02
    for _ in range(4):
        iron = [(505, 0.8, 0.7), (790, 1.0, 0.5), (1230, 0.6, 0.3), (1940, 0.28, 0.17), (2900, 0.1, 0.09)]
        put(x, struck(iron, 1.0, 1.0, 0.14), at, near(0.75, 0.2))
        put(x, struck(iron, 0.8, 1.4, 0.1), at + near(0.2, 0.12), near(0.3, 0.3))
        at += near(0.52, 0.1)
    return x


def zurgalai():
    """A horse at a trot before a sleigh, with bells on its collar."""
    x = silence(2.7)
    at = 0.02
    for i in range(7):
        put(x, bells(near(1.0 if i % 2 == 0 else 0.6, 0.12)), at, 0.8)
        at += near(0.31, 0.03)
    return x


def copite():
    """Four hooves on a dry road."""
    x = silence(2.0)
    at = 0.02
    while at < 1.8:
        for step, g in ((0, 1), (0.13, 0.6)):
            put(x, wood(0.7 * g, 1.6, 0.16), at + step, near(0.9, 0.15))
        at += near(0.36, 0.05)
    return x


def clampanit():
    """A stork claps its beak, quicker and quicker."""
    x = silence(1.6)
    at, gap = 0.02, 0.12
    while at < 1.4:
        put(x, modes([(1250, 1, 0.02), (2150, 0.7, 0.014), (3300, 0.4, 0.01)], 0.06, 0.05), at, near(0.8, 0.15))
        at += gap
        gap = max(0.052, gap * 0.9)
    return x


def slid(at, pitch):
    """An acorn along its groove, and what it comes up against."""
    x = silence(0.24)
    put(x, rub(at, 500, 2600, 70, 0.75), 0, 0.2)
    put(x, modes([(near(620 * pitch, 0.02), 1.0, 0.045), (1090 * pitch, 0.6, 0.03), (1800 * pitch, 0.3, 0.018)], 0.12, 0.02), at, 0.5)
    put(x, tick(0.003, 900, 4200), at, 0.12)
    return x


def pornit():
    return slid(0.075, 1.22)


def oprit():
    return slid(0.075, 0.86)


def bob():
    """One kernel, set down on a plank."""
    x = silence(0.18)
    put(x, modes([(1480, 0.5, 0.03), (2260, 0.4, 0.022), (3350, 0.2, 0.014)], 0.08, 0.1), 0, 0.3)
    put(x, wood(0.2, 1.2, 0.15), 0)
    put(x, modes([(1520, 0.5, 0.02), (2300, 0.3, 0.014)], 0.05, 0.1), 0.055, 0.1)
    return x


def fila():
    """One leaf among others, pushed aside. Shorter than a page."""
    x = silence(0.2)
    put(x, rub(near(0.1, 0.15), 1500, 7500, 150, 0.35), 0, 0.3)
    put(x, slap(0.2, 0.006), 0.085, 0.12)
    return x


def treapta():
    """A peg going over a notch."""
    x = silence(0.06)
    put(x, modes([(near(980, 0.04), 1.0, 0.016), (1720, 0.5, 0.01)], 0.04, 0.03), 0, 0.5)
    put(x, tick(0.002, 900, 4000), 0, 0.1)
    return x


def degete():
    """Fingers on the table, one after another, from somebody who's waiting."""
    x = silence(1.3)
    for start in (0, 0.52):
        for i in range(4):
            put(x, wood(0.32 + i * 0.05, 1.4, 0.2), start + near(i * 0.082 + 0.01, 0.06))
            put(x, tick(0.002, 700, 3000), start + i * 0.082 + 0.01, 0.05)
    return x


# ---------- from around, a way off

def T(s):
    return np.arange(int(s * SR)) / SR


def env(s, xs, ys):
    return np.interp(T(s), xs, ys)


def far(x, dull=1500, wet=0.8, room=1.6):
    """Outside and a way off: what's sharp in it is lost, and the yard answers."""
    return lowpass(in_room(lowpass(x, dull, 2), wet, room), dull * 1.4, 1)


def tone(points, s, parts=((1, 1), (2, 0.2), (3, 0.06))):
    f = np.interp(T(s), *zip(*points))
    p = 2 * np.pi * np.cumsum(f) / SR
    return sum(g * np.sin(k * p) for k, g in parts)


def vrabii():
    """Sparrows in the yard."""
    x=silence(4)
    for _ in range(3):
        at=rng.uniform(0,2.6); base=rng.uniform(3300,4300)
        for _ in range(rng.integers(3,7)):
            d=rng.uniform(.04,.09); put(x,tone([(0,base*1.15),(d*.5,near(base*1.3)),(d,base*.9)],d,((1,1),(2,.12)))*np.hanning(int(d*SR)),at,rng.uniform(.3,.9)); at+=rng.uniform(.1,.24)
    return in_room(lowpass(x,6000),.4,.8)


def cuc():
    """A cuckoo at the edge of the wood."""
    x=silence(5.2)
    for i in range(4):
        for off,f,d in ((0,660,.16),(.34,525,.27)):
            put(x,tone([(0,f*.97),(.03,f),(d,f*.97)],d,((1,1),(2,.05)))*env(d,[0,.03,d*.7,d],[0,1,.8,0]),.05+i*1.25+off,.9 if off==0 else .8)
    return far(x,1800,.8,1.8)


def greieri():
    """Three crickets, each with its own beat."""
    x=silence(8)
    for f,rate,g,ph in ((4300,1.75,1,0),(4720,2.05,.5,.31),(3950,1.5,.35,.6)):
        at=.1+ph
        while at<7.6:
            for k in range(3):
                d=.028; put(x,np.sin(2*np.pi*near(f,.003)*T(d))*np.hanning(int(d*SR)),at+k*.045,g*rng.uniform(.8,1))
            at+=near(1/rate,.05)
    n=len(x); f=int(1.4*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f)
    return in_room(x,.3,.6)


def caini():
    """Dogs that answer each other from one end of the village to the other."""
    x=silence(7)
    for at,p,s,g in ((.05,262,1.05,1),(.4,275,1.05,1),(1.6,380,.82,.4),(1.86,395,.82,.45),(2.12,385,.82,.4),(3.5,258,1.05,.9),(4.7,205,1.25,.3),(5.15,200,1.25,.3)):
        put(x,bark(near(.19),near(p,.03),s,.4),at,g)
    return far(x,1500,.9,1.6)


def bufnita():
    """An owl, far off."""
    x=silence(5.4)
    for at,d,g in ((.05,.3,.7),(.62,.14,.5),(.84,.14,.5),(1.12,.75,1),(3.3,.3,.6),(3.86,.14,.4),(4.07,.14,.4),(4.33,.75,.85)):
        put(x,(tone([(0,345),(d*.3,372),(d,340)],d,((1,1),(2,.1)))+.05*band(noise(d),300,900))*env(d,[0,.06,d*.6,d],[0,1,.8,0]),at,g)
    return far(x,1000,.9,2)


def vant():
    """The wind in the chimney."""
    s=9; w=lambda r:np.interp(T(s),np.linspace(0,s,r),rng.uniform(0,1,r)); g=w(9)
    x=lowpass(noise(s),500)*(.25+.5*g)
    ph=2*np.pi*np.cumsum(255+70*g+8*lowpass(noise(s),3)*20)/SR
    howl=band(noise(s),200,420,2)*(.2+g)*1.6+.09*np.sin(ph)*g**2
    return in_room((x+howl)*env(s,[0,2,s-2.5,s],[0,1,1,0]),.4,.9)


def zapada():
    """Somebody walks by through the snow."""
    x=silence(4.6); at=.05
    for i in range(7):
        d=.24; crunch=band(noise(d),900,5200)*(np.abs(lowpass(noise(d),160))*9+.15)*env(d,[0,.04,.12,d],[0,1,.5,0])
        put(x,crunch+.8*lowpass(noise(d),350)*env(d,[0,.03,d],[0,1,0]),at,.35+.6*np.sin(np.pi*(i+.7)/7.5)); at+=near(.58,.05)
    return in_room(lowpass(x,3800),.2,.4)


def lemn():
    """The stove is opened, a log goes on and catches, and it is closed again."""
    x=silence(3); put(x,modes([(900,.6,.05),(1500,.4,.03),(2600,.2,.02)],.15),.05,.5); put(x,rub(.3,300,1800,60),.12,.35)
    put(x,wood(1,3,.4),.5,.9); put(x,wood(.6,3,.4),.66,.6)
    at=.6
    while at<2.7: put(x,tick(rng.uniform(.001,.004),900,5200),at,rng.uniform(.05,.5)*np.exp(-(at-.6)/1.1)); at+=rng.exponential(.035)
    put(x,modes([(900,.6,.05),(1500,.4,.03),(2600,.2,.02)],.15),2.75,.4); return in_room(x,.2)


BELL = [(.5,.8,9,.05),(1,.7,6,.012),(1.183,.75,5,.008),(1.506,.3,3.5,.006),(2,.8,3.2,.003),(2.514,.25,1.6,.002),(3.011,.3,1.2,.002),(4.166,.14,.6,.001)]


def bell(f0,s,parts):
    """Every tone is two that beat, the low ones come up slowly and last the longest."""
    t=T(s); x=np.zeros(len(t))
    for r,g,d,rise in parts:
        for o,sh in ((.9993,.6),(1.0009,.4)): x+=g*sh*np.exp(-6.9*t/d)*(1-np.exp(-t/rise))*np.sin(2*np.pi*f0*r*o*t+rng.uniform(0,6.28))
    return x


def clopot():
    """The church bell of the next village."""
    x=silence(13)
    for i in range(4): put(x,bell(262,6,BELL),.05+i*2.35+rng.uniform(0,.06),near(.9,.08))
    return far(x,2600,.5,2.6)


def acordaj():
    """Strings touched with a finger, to see if they are in tune."""
    x=silence(4.6)
    for at,n_,c in ((.05,'G3',-20),(.75,'G3',0),(1.45,'D4',-25),(2.0,'D4',0),(2.7,'A4',0),(3.0,'E5',0),(3.35,'A4',0),(3.36,'E5',0)): put(x,pluck(hz(n_)*2**(c/1200),1.2,'cobza',.6),at,.8)
    return in_room(lowpass(x,3600),.25,.6)




def cracks(count, seconds, gain=1.0):
    """Dry wood that gives a little: single ticks, never evenly spaced and never
    fast enough to run into each other. Run together they have a pitch, and with
    the low tones of a plank that's the throat of an ox."""
    x = silence(seconds + 0.2)
    gaps = rng.uniform(0.6, 1.8, count)
    for d in np.cumsum(gaps) / gaps.sum() * seconds:
        up = rng.uniform(0.85, 1.25)
        g = gain * rng.uniform(0.35, 1)
        put(x, modes([(1150 * up, 0.6, 0.014), (1900 * up, 1.0, 0.011), (2950 * up, 0.5, 0.008), (4300 * up, 0.2, 0.005)], 0.05), d, 0.4 * g)
        put(x, tick(0.0015, 1400, 6000), d, 0.25 * g)
    return x


def scaun():
    """Somebody shifts on a chair: the joints tick, and a leg comes down."""
    x = silence(1.3)
    put(x, cracks(6, 0.55), 0.03)
    put(x, wood(0.55, 4), 0.72)
    put(x, cracks(2, 0.16, 0.6), 0.86)
    return in_room(x, 0.2)


AROUND = {vrabii: -31, cuc: -29, greieri: -33, caini: -29, bufnita: -29, vant: -31, zapada: -31, lemn: -28, clopot: -30, acordaj: -28}


# ---------- the corn that changes hands, the knife and the end of a game

def grains(count, spread):
    """Kernels poured on the table: the first ones on wood, the rest on corn."""
    x = silence(spread + 0.4)
    for i, d in enumerate(np.sort(spread * rng.beta(1.6, 2.2, count))):
        g = rng.uniform(0.35, 1) * (1 if i < 8 else 0.7)
        put(x, modes([(1480, 0.5, 0.03), (2260, 0.4, 0.022), (3350, 0.2, 0.014)], 0.08, 0.2), d, 0.28 * g)
        put(x, wood(0.14 * g, 0.9, 0.15), d)
    return x


def putine():
    return grains(4, 0.16)


def multe():
    return grains(34, 0.75)


def cutit():
    """A notch: the blade goes in, rocks, and a chip comes off."""
    x = silence(0.95)
    for d, long, g in ((0, 0.13, 0.8), (0.27, 0.16, 1.0), (0.56, 0.1, 0.7)):
        long = near(long, 0.1)
        put(x, rub(long, 700, 3600, 150, 0.7), d, 0.42 * g)
        put(x, rub(long, 240, 800, 110, 0.7), d, 0.5 * g)
        put(x, tick(0.004, 900, 4200), d + long, 0.3 * g)
        put(x, modes([(410, 0.6, 0.05), (690, 0.5, 0.035), (1120, 0.3, 0.02)], 0.15), d + long, 0.22 * g)
    return x


def foiala():
    """Everybody moves a little on their benches: sleeves and skirts, a tick of
    the wood and a heel on the floor."""
    x = silence(1.1)
    for d in (0.02, 0.24, 0.5):
        put(x, rub(near(0.3, 0.2), 1100, 5200, 30, 0.45), near(d + 0.02, 0.3), 0.3)
    put(x, cracks(2, 0.2, 0.5), 0.34)
    put(x, wood(0.3, 6), 0.72)
    return x


# Four beats of each place, on its own instrument, as if somebody had been
# waiting for the last card.
ENDINGS = {
    'crisana': ('vioara', [('A4', 0.16), ('C#5', 0.16), ('E5', 0.16), ('D5', 0.16), ('C#5', 0.16), ('B4', 0.16), ('A4', 0.7)], ('A2', 'E3', 'A3', 'C#4')),
    'ardeal': ('fluier', [('G5', 0.3), ('A5', 0.15), ('B5', 0.15), ('A5', 0.3), ('F#5', 0.2), ('G5', 0.8)], ('G2', 'D3', 'B3', 'D4')),
    'banat': ('taragot', [('D5', 0.18), ('E5', 0.18), ('F#5', 0.18), ('G5', 0.18), ('E5', 0.18), ('C#5', 0.18), ('D5', 0.75)], ('D3', 'A3', 'D4', 'F#4')),
    'maramures': ('vioara', [('D5', 0.14), ('F#5', 0.14), ('G#5', 0.14), ('A5', 0.28), ('F#5', 0.14), ('E5', 0.14), ('D5', 0.7)], ('D3', 'A3', 'D4', 'A4')),
    'sibiu': ('titera', [('G4', 0.24), ('B4', 0.24), ('D5', 0.24), ('F#4', 0.24), ('G4', 0.8)], ('G2', 'D3', 'B3')),
    'harghita': ('tambal', [('A4', 0.15), ('C5', 0.15), ('E5', 0.15), ('D5', 0.15), ('B4', 0.15), ('G#4', 0.15), ('A4', 0.8)], ('A2', 'E3', 'A3', 'C4')),
}


def ending(lead, notes, chord):
    x = silence(sum(long for _, long in notes) + 1.3)
    at, before = 0.0, None
    for i, (note, long) in enumerate(notes):
        last = i == len(notes) - 1
        play_part(lead, x, note, long, at, 0.6 if last else 0.52, 1, False, before)
        if last or i == 0:
            for j, one in enumerate(chord):
                put(x, pluck(hz(one), 1.5 if last else 0.6, 'chitara', 0.34 if last else 0.22), at + j * 0.014)
        at, before = at + long, hz(note)
    return lowpass(x, 5200) * np.minimum(1, np.linspace(6, 0, len(x)))


def ear(x):
    """How loud it is where it's loudest, in dB, as an ear hears it: a tenth of
    a second counts, deep tones less and those around 3 kHz the most."""
    x = np.concatenate([x, silence(0.3)])
    f2 = np.fft.rfftfreq(len(x), 1 / SR) ** 2
    curve = 1.2589 * 12194 ** 2 * f2 ** 2 / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))
    heard = np.fft.irfft(np.fft.rfft(x) * curve, len(x)) ** 2
    n = int(0.1 * SR)
    total = np.concatenate([[0], np.cumsum(heard)])
    return 10 * np.log10((total[n:] - total[:-n]).max() / n)


def write_heard(name, x, loud, most=0.92):
    """Written as loud as asked for to the ear. A thud can't always be."""
    peak = np.abs(x).max()
    write(name, x, min(most, peak * 10 ** ((loud - ear(x)) / 20)))


def soft(notes, gap, seconds, dull, kind='chitara'):
    """A few strings touched with the finger, not with a pick."""
    return lowpass(few(notes, gap, seconds, kind, 0.45), dull)


# How loud each is to the ear (see ear), and how many different ones there are.
# Cards on wood are the measure, at about -32. What tells something is a little
# over them, a fist and a dog more, and paper stays under everything.
EFFECTS = {
    card: (-32, 4), slam: (-29, 3), pound: (-26, 3), draw: (-34, 4), collect: (-33, 2), shuffle: (-32, 2), cut: (-32, 2),
    knuckles: (-31, 3), corn: (-32, 3), chalk: (-33, 2), drawer: (-33, 2), door: (-35, 2), tap: (-36, 3), no: (-36, 1), clink: (-31, 2), purr: (-31, 1), page: (-35, 3), leaf: (-37, 2),
    musca: (-31, 2), toarna: (-30, 1), sorbi: (-30, 2), blid: (-28, 1), ou: (-32, 2), fitil: (-33, 1), colinda: (-24, 1),
    cotcodac: (-30, 2), gagait: (-30, 2), latrat: (-28, 2), talanga: (-31, 2), zurgalai: (-31, 2), copite: (-35, 1), clampanit: (-33, 1),
    pornit: (-36, 2), oprit: (-37, 2), bob: (-38, 3), fila: (-37, 3), treapta: (-40, 2), degete: (-36, 2), scaun: (-34, 1),
    putine: (-34, 2), multe: (-31, 2), cutit: (-31, 2), foiala: (-38, 2),
}
STRUMS = {
    'call': (lambda: soft(['A3', 'D4', 'F4'], 0.08, 1.5, 2600), -28), 'good': (lambda: soft(['D3', 'A3', 'D4', 'F#4', 'A4'], 0.09, 1.9, 2400), -27),
    'bad': (lambda: soft(['F4', 'E4', 'D4', 'A3'], 0.2, 1.7, 2200), -28), 'caught': (lambda: soft(['A3', 'Eb4'], 0.13, 1.3, 2400, 'cobza'), -28), 'honest': (lambda: soft(['A3', 'E4', 'A4'], 0.1, 1.5, 2400), -28),
}


def effects(only=None):
    for make, (loud, count) in EFFECTS.items():
        for i in range(count if not only or make.__name__ in only else 0):
            write_heard(f'{make.__name__}-{i + 1}', trimmed(in_room(make())), loud)
    for name, (make, loud) in STRUMS.items():
        if not only or name in only:
            write_heard(f'{name}-1', trimmed(in_room(make(), 0.2, 0.5)), loud)
    for name, how in ENDINGS.items():
        if not only or 'gata' in only:
            write_heard(f'gata-{name}-1', trimmed(in_room(ending(*how), 0.2, 0.5)), -27)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    if sys.argv[1:]:
        effects(None if sys.argv[1:] == ['efecte'] else sys.argv[1:])
        sys.exit()
    for old in OUT.glob('*.mp3'):
        old.unlink()
    effects()
    for make, loud in AROUND.items():
        write_heard(make.__name__, trimmed(make()), loud)
    write('soba', stove(), 0.5, '56k')
    write('iarmaroc', fairground(), 0.2, '40k') # well under the music
    write('ceas', in_room(clock(), 0.25, 0.4)[:8 * SR], 0.5, '56k')
    for name, (sections, mix) in TUNES.items():
        for text, _, beats, _, _ in sections:  # every bar has to be full
            assert all(abs(sum(long for _, long, _ in melody) - beats) < 1e-6 for _, melody in bars(text)), name
        x = tune(sections, mix)
        # All equally loud to the ear, however sharp their notes are.
        write(name, x, min(0.76, 0.13 * np.abs(x).max() / np.sqrt((x ** 2).mean())), '72k')
