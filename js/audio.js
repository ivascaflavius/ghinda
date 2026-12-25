// audio.js
// Effects and music, made in the browser, so there's nothing to download.
// Browsers allow sound only after a tap or a key, and the sound system sleeps
// whenever there's nothing to hear, or it keeps using the battery.

import { getSettings } from './settings.js';

const STEP = 0.34; // seconds between the beats of the music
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
    limiter.threshold.value = -14;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.connect(ctx.destination);
    effects = ctx.createGain();
    music = ctx.createGain();
    music.gain.value = 0;
    effects.connect(limiter);
    music.connect(limiter);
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
const knock = (at, gain) => { tone(effects, 150, { at, to: 62, type: 'sine', gain, long: 0.16 }); rustle({ at, freq: 700, gain: gain * 0.5, long: 0.05 }); };

const SOUNDS = {
  tap: () => rustle({ freq: 1500, gain: 0.25, long: 0.05 }),
  no: () => tone(effects, 190, { to: 150, type: 'sine', gain: 0.2, long: 0.12 }),
  card: () => { rustle({ gain: 0.45 }); knock(ctx.currentTime + 0.05, 0.22); },
  slam: () => { knock(ctx.currentTime, 0.75); rustle({ freq: 1800, gain: 0.5, long: 0.12 }); },
  drawer: () => { rustle({ freq: 420, wide: 0.6, gain: 0.5, long: 0.22 }); knock(ctx.currentTime + 0.18, 0.3); },
  collect: () => [0, 0.05, 0.1].forEach((d) => rustle({ at: ctx.currentTime + d, freq: 2000, gain: 0.22 })),
  shuffle: () => { for (let i = 0; i < 14; i++) rustle({ at: ctx.currentTime + i * 0.045 + (i > 6 ? 0.12 : 0), freq: 2600 + (i % 3) * 500, gain: 0.22, long: 0.05 }); },
  chalk: () => [0, 0.09].forEach((d) => rustle({ at: ctx.currentTime + d, freq: 4200, wide: 3, gain: 0.4, long: 0.07 })),
  call: () => [440, 554, 659].forEach((freq, i) => tone(effects, freq, { at: ctx.currentTime + i * 0.09, gain: 0.24, long: 0.35 })),
  good: () => [440, 523, 659, 880].forEach((freq, i) => tone(effects, freq, { at: ctx.currentTime + i * 0.11, long: 0.45 })),
  bad: () => [392, 349, 294].forEach((freq, i) => tone(effects, freq, { at: ctx.currentTime + i * 0.17, gain: 0.22, long: 0.45 })),
};

export function playSound(name) {
  const { muted, sound } = getSettings();
  if (!touched || muted || !sound || document.hidden || !start()) return;
  if (ctx.currentTime - last[name] < REPEAT) return;
  last[name] = ctx.currentTime;
  effects.gain.value = sound / 100;
  SOUNDS[name]();
  if (!timer) sleepSoon();
}

// What sounds on each beat: a slow tune of our own in the old village scale
// with a raised fourth, over an open fifth. The two parts are of different
// lengths, so it takes a while to come round again. Pure, so it can be tested.
const BASS = [110, 110, 146.8, 110, 98, 110, 82.4, 110];
const TUNE = [
  440, 0, 494, 523, 0, 622.3, 0, 659.3, 0, 0, 622.3, 523, 494, 0, 440, 0, 0,
  523, 0, 622.3, 659.3, 0, 784, 740, 659.3, 0, 622.3, 0, 523, 494, 0, 440, 0, 0,
];
export function beat(n) {
  const notes = [];
  if (n % 4 === 0) notes.push({ freq: BASS[Math.floor(n / 8) % 8], long: 1.1, gain: 0.3 });
  if (TUNE[n % TUNE.length]) notes.push({ freq: TUNE[n % TUNE.length], long: 0.6, gain: 0.12 });
  return notes;
}

function plan() {
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  for (; nextAt < ctx.currentTime + AHEAD; nextAt += STEP, step++) {
    beat(step).forEach(({ freq, long, gain }) => tone(music, freq, { at: nextAt, long, gain }));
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

export function setMusic(on) {
  if (wanted === on) return;
  wanted = on;
  updateSound();
}

export function startAudio() {
  ['pointerup', 'keydown'].forEach((type) => document.addEventListener(type, () => { if (!touched) { touched = true; updateSound(); } }, { capture: true }));
  document.addEventListener('visibilitychange', updateSound);
}
