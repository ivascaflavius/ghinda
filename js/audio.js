// audio.js
// Effects and music, made in the browser, so there's nothing to download.
// Browsers allow sound only after a tap or a key, and the sound system sleeps
// whenever there's nothing to hear, or it keeps using the battery.

import { getSettings } from './settings.js';

const AHEAD = 0.7; // how far ahead notes are planned, so a busy page never makes it stumble
const FADE = 0.4;
const REPEAT = 0.05; // the same effect again sooner than this only adds loudness
let ctx = null;
let effects = null;
let music = null;
let touched = false;
let wanted = false;
let timer = null;
let sleep = null;
let step = 0;
let nextAt = 0;
const last = {}; // when each effect was last heard

function start() {
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    ctx = new Context();
    // Where the browser allows it, play alongside the person's own music.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    const limiter = ctx.createDynamicsCompressor(); // keeps stacked sounds from clipping
    // High enough that a blow on the table stands out from a card laid down.
    limiter.threshold.value = -5;
    limiter.knee.value = 4;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.002;
    limiter.connect(ctx.destination);
    const all = ctx.createGain();
    all.gain.value = 1.3;
    all.connect(limiter);
    effects = ctx.createGain();
    music = ctx.createGain();
    music.gain.value = 0;
    effects.connect(all);
    music.connect(all);
  }
  clearTimeout(sleep);
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return true;
}

function tone(out, freq, { at = ctx.currentTime, to = freq, type = 'triangle', gain = 0.3, long = 0.2 } = {}) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + long);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, at + long);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + long + 0.05);
}

let hiss = null;
// A short rustle: paper, wood, chalk.
function rustle({ at = ctx.currentTime, freq = 2400, wide = 0.8, gain = 0.3, long = 0.09 } = {}) {
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = hiss;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = freq;
  band.Q.value = wide;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, at + long);
  source.connect(band).connect(env).connect(effects);
  source.start(at, Math.random() * 0.3);
  source.stop(at + long + 0.02);
}
// Never twice quite the same.
const near = (freq, by = 0.06) => freq * (1 + (Math.random() * 2 - 1) * by);
function knock(at, gain) {
  const freq = near(150);
  tone(effects, freq, { at, to: freq * 0.41, type: 'sine', gain, long: 0.16 });
  rustle({ at, freq: 700, gain: gain * 0.5, long: 0.05 });
}
// A fist, or a card with the whole palm behind it, on an old wooden table:
// the blow, the boards answering, then the lamp glass and the corn settling.
function pound(at) {
  tone(effects, near(98), { at, to: 38, type: 'sine', gain: 1.1, long: 0.36 });
  // A phone can't sound that low: this is the part it plays.
  tone(effects, near(390), { at, to: 170, gain: 0.8, long: 0.12 });
  rustle({ at, freq: 850, wide: 0.5, gain: 2.4, long: 0.09 });
  rustle({ at, freq: 2300, gain: 1, long: 0.04 });
  [0.07, 0.12, 0.18, 0.27].forEach((d, i) => tone(effects, near(2750 + (i % 2) * 420), { at: at + d, type: 'sine', gain: 0.05 / (i + 1), long: 0.07 }));
  [0.1, 0.16, 0.24].forEach((d) => tone(effects, near(760, 0.2), { at: at + d, to: 400, type: 'sine', gain: 0.07, long: 0.035 }));
}
const chime = (at, notes, gap, more) => notes.forEach((freq, i) => tone(effects, freq, { at: at + i * gap, gain: 0.24, long: 0.42, ...more }));

// Each gets the moment it should sound.
const SOUNDS = {
  tap: (at) => rustle({ at, freq: 1500, gain: 0.25, long: 0.05 }),
  no: (at) => tone(effects, 190, { at, to: 150, type: 'sine', gain: 0.2, long: 0.12 }),
  card: (at) => { rustle({ at, freq: near(2400), gain: 0.45 }); knock(at + 0.05, 0.22); },
  slam: (at) => { knock(at, 0.75); rustle({ at, freq: 1800, gain: 0.5, long: 0.12 }); },
  pound,
  drawer: (at) => { rustle({ at, freq: 420, wide: 0.6, gain: 0.5, long: 0.22 }); knock(at + 0.18, 0.3); },
  draw: (at) => rustle({ at, freq: near(2900), gain: 0.3, long: 0.1 }),
  corn: (at) => [0, 0.05, 0.12].forEach((d, i) => tone(effects, near(900 - i * 120), { at: at + d, to: 420, type: 'sine', gain: 0.16, long: 0.05 })),
  knock: (at) => { knock(at, 0.9); knock(at + 0.09, 0.5); },
  collect: (at) => [0, 0.05, 0.1].forEach((d) => rustle({ at: at + d, freq: near(2000), gain: 0.22 })),
  shuffle: (at) => { for (let i = 0; i < 14; i++) rustle({ at: at + i * 0.045 + (i > 6 ? 0.12 : 0), freq: 2600 + (i % 3) * 500, gain: 0.22, long: 0.05 }); },
  chalk: (at) => [0, 0.09].forEach((d) => rustle({ at: at + d, freq: near(4200), wide: 3, gain: 0.4, long: 0.07 })),
  call: (at) => chime(at, [440, 554, 659], 0.09),
  caught: (at) => chime(at, [622, 587, 440], 0.12), // a lie found out
  honest: (at) => chime(at, [440, 587], 0.14),
  good: (at) => chime(at, [440, 523, 659, 880], 0.11, { gain: 0.3 }),
  bad: (at) => chime(at, [392, 349, 294], 0.17),
};

// wait: seconds until it's heard, such as while a card is still in the air.
export function playSound(name, wait = 0) {
  const { muted, sound } = getSettings();
  if (!touched || muted || !sound || document.hidden || !start()) return;
  const at = ctx.currentTime + wait;
  if (at - last[name] < REPEAT) return;
  last[name] = at;
  effects.gain.value = sound / 100;
  SOUNDS[name](at);
  // Felt too, where the device can. The setting for effects covers it.
  if (name === 'pound') setTimeout(() => navigator.vibrate?.(28), wait * 1000);
  if (!timer) sleepSoon();
}

// The music: tunes of our own, plucked as on a zither, in the old village scale
// with a raised fourth. At the table it's slow, over an open fifth; at the
// wedding it's a dance. The bass and the tune are of different lengths, so it
// takes a while to come round again.
const A = [440, 494, 523.3, 622.3, 659.3, 740, 784, 880]; // la si do re# mi fa# sol la
const notes = (text) => text.split(' ').filter(Boolean).map((c) => (c === '.' ? 0 : A[c - 1]));
const TUNES = {
  masa: {
    step: 0.34, every: 4, hold: 8,
    bass: [110, 110, 146.8, 110, 98, 110, 82.4, 110],
    tune: notes('1 . 2 3 . 4 . 5 . . 4 3 2 . 1 . .  3 . 4 5 . 7 6 5 . 4 . 3 2 . 1 . .  5 . 5 6 7 . 8 . 7 6 5 . 4 . 5 . .  3 4 5 . 4 3 2 . 1 . 2 . 1 . . . .'),
  },
  nunta: {
    step: 0.19, every: 4, hold: 16, off: true,
    bass: [110, 110, 146.8, 164.8, 110, 98, 82.4, 110],
    tune: notes('1 3 5 3 4 5 3 .  1 3 5 6 7 6 5 .  8 7 6 5 7 6 5 4  5 4 3 2 1 . 1 .  5 5 6 7 8 . 7 6  5 6 5 4 3 . 5 .  4 5 4 3 2 3 4 2  1 3 2 . 1 . . .  5 4 3 .'),
  },
};
// What sounds on a beat. Pure, so it can be tested. When it's tense the tune
// stops, and what's left is the bass, beating like a heart.
export function beat(n, name = 'masa', tense = false) {
  const { bass, tune, every, hold, off } = TUNES[name];
  const low = bass[Math.floor(n / hold) % bass.length];
  if (tense) {
    const at = n % 4;
    return at < 2 ? [{ freq: at ? 73.4 : 82.4, long: 0.3, gain: at ? 0.2 : 0.3 }, ...(n % 16 ? [] : [{ freq: 220, long: 1.4, gain: 0.07 }])] : [];
  }
  const list = [];
  if (n % every === 0) list.push({ freq: low, long: off ? 0.35 : 1.1, gain: 0.28 });
  if (off && n % every === 2) list.push({ freq: low * 2, long: 0.12, gain: 0.08 }, { freq: low * 3, long: 0.12, gain: 0.06 });
  const freq = tune[n % tune.length];
  if (freq) list.push({ freq, long: off ? 0.3 : 0.7, gain: 0.12 });
  return list;
}

let playing = 'masa';
let tension = false;
export function setTension(on) { tension = !!on; }

function plan() {
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  for (; nextAt < ctx.currentTime + AHEAD; nextAt += TUNES[playing].step, step++) {
    beat(step, playing, tension).forEach(({ freq, long, gain }) => {
      tone(music, freq, { at: nextAt, long, gain });
      // The second string of the pair, a hair out of tune, and the shine on top.
      if (freq > 200) tone(music, freq * 2.004, { at: nextAt, long: long * 0.5, gain: gain * 0.25, type: 'sine' });
    });
  }
}

function fadeTo(level) {
  const now = ctx.currentTime;
  music.gain.cancelScheduledValues(now);
  music.gain.setValueAtTime(music.gain.value, now);
  music.gain.linearRampToValueAtTime(level, now + FADE);
}

function sleepSoon() {
  clearTimeout(sleep);
  sleep = setTimeout(() => { if (!timer) ctx.suspend().catch(() => {}); }, 1500);
}

// Call after anything that decides whether there's sound: a setting, or the
// page being hidden or shown.
export function updateSound() {
  const { muted, music: level } = getSettings();
  if (wanted && touched && !muted && level && !document.hidden) {
    if (!start()) return;
    fadeTo((level / 100) * 0.6);
    if (!timer) { plan(); timer = setInterval(plan, 200); }
  } else if (ctx) {
    clearInterval(timer);
    timer = null;
    fadeTo(0);
    sleepSoon();
  }
}

// Which tune, or null for none.
export function setMusic(name) {
  if (name && name !== playing) { playing = name; step = 0; }
  if (wanted === !!name) return;
  wanted = !!name;
  if (!wanted) tension = false;
  updateSound();
}

export function startAudio() {
  ['pointerup', 'keydown'].forEach((type) => document.addEventListener(type, () => { if (!touched) { touched = true; updateSound(); } }, { capture: true }));
  document.addEventListener('visibilitychange', updateSound);
}
