// audio.js
// Effects, the room and the music, from the files that tools/make_sounds.py
// makes. Browsers allow sound only after a tap or a key, so nothing is fetched
// before that, and the sound system sleeps whenever there's nothing to hear,
// or it keeps using the battery.

import { getSettings } from './settings.js';

const FADE = 0.9;
const REPEAT = 0.05; // the same effect again sooner than this only adds loudness

// How many different recordings there are of each, so it never sounds the same
// twice in a row.
export const EFFECTS = {
  card: 4, slam: 3, pound: 3, draw: 4, collect: 2, shuffle: 2, cut: 2, knuckles: 3, corn: 3,
  chalk: 2, drawer: 2, door: 2, tap: 3, no: 1, clink: 2, purr: 1, page: 3, leaf: 2, musca: 2, toarna: 1, sorbi: 2, blid: 1, ou: 2, fitil: 1, colinda: 1,
  cotcodac: 2, gagait: 2, latrat: 2, talanga: 2, zurgalai: 2, copite: 1, clampanit: 1, pornit: 2, oprit: 2, bob: 3, fila: 3, treapta: 2, degete: 2, call: 1, good: 1, bad: 1, caught: 1, honest: 1,
};
const PITCHED = ['call', 'good', 'bad', 'caught', 'honest']; // these stay in tune
// Each brings the music of their own place; the fair has a polka.
export const TUNES = { florea: 'crisana', vasile: 'ardeal', patru: 'banat', ileana: 'maramures', hans: 'sibiu', aron: 'harghita', targ: 'polca' };

// How loud each layer is. When it's tense the music steps back, and what's
// left is the stove and the clock on the wall.
export const levels = (tense) => (tense ? { tune: 0.16, soba: 0.8, ceas: 0.55 } : { tune: 0.8, soba: 0.5, ceas: 0 });

let ctx = null;
let effects = null;
let music = null;
let touched = false;
let playing = null; // the place whose music should be heard, or null
let tension = false;
let sleep = null;
const sounding = new Set(); // the effects that can be heard now
let until = 0; // when the last effect that's playing is over, on the clock of ctx
const layers = {}; // what goes round and round: { source, gain }
const last = {}; // when each effect was last heard, and which one it was
const files = {};

function start() {
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    ctx = new Context();
    // Where the browser allows it, play alongside the person's own music.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    const limiter = ctx.createDynamicsCompressor(); // keeps stacked sounds from clipping
    limiter.threshold.value = -4;
    limiter.knee.value = 4;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.002;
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

const early = {};
function bytes(name) {
  const known = early[name];
  delete early[name];
  return known ?? fetch(`sounds/${name}.mp3`, { priority: 'low' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
}
// The first tap comes before anything can be played, but what it sounds like
// can be on its way already.
export function fetchFirstSounds() {
  if (getSettings().muted) return;
  [...takes('door'), ...takes('tap'), ...takes('page')].forEach((name) => { early[name] = bytes(name); early[name].catch(() => {}); });
}

// Kept as the promise of a sound. One that doesn't arrive is only missed, and
// asked for again the next time.
function fetched(name) {
  // Sounds can wait: cards and faces come first.
  files[name] ??= bytes(name)
    .then((data) => new Promise((done, failed) => { ctx.decodeAudioData(data, done, failed); }))
    .catch(() => { delete files[name]; return null; });
  return files[name];
}
const takes = (name) => Array.from({ length: EFFECTS[name] }, (_, i) => `${name}-${i + 1}`);

let played = 0; // how many effects so far

// wait: seconds until it's heard, such as while a card is still in the air.
// rate: how fast it's played, for one that makes several notes.
export async function playSound(name, wait = 0, rate = 0) {
  const { muted, sound } = getSettings();
  if (!touched || muted || !sound || document.hidden || !start()) return;
  played++;
  const at = ctx.currentTime + wait;
  const before = last[name];
  if (before && at - before.at < REPEAT && !rate) return;
  const others = takes(name).filter((take, i, all) => all.length === 1 || take !== before?.take);
  const take = others[Math.floor(Math.random() * others.length)];
  last[name] = { at, take };
  // Felt too, where the device can. The setting for effects covers it.
  if (name === 'pound') setTimeout(() => navigator.vibrate?.(28), wait * 1000);
  sleepSoon();
  const buffer = await fetched(take);
  if (!buffer || ctx.currentTime > at + 0.25) return; // too late is worse than never
  effects.gain.value = sound / 100;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  if (rate) source.playbackRate.value = rate;
  else if (!PITCHED.includes(name)) source.playbackRate.value = 0.95 + Math.random() * 0.1;
  source.connect(effects);
  const from = Math.max(at, ctx.currentTime);
  source.start(from);
  sounding.add(source);
  source.onended = () => { sounding.delete(source); if (name === 'colinda') balance(); };
  // Two tunes at once are none: the other waits until this one is over.
  if (name === 'colinda' && layers.tune) glide(layers.tune.gain.gain, 0, 0.8);
  until = Math.max(until, from + buffer.duration / source.playbackRate.value);
  sleepSoon();
}

function glide(param, to, seconds = FADE) {
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(to, now + seconds);
}

async function addLayer(name, file) {
  if (layers[name]?.file === file) return;
  const old = layers[name];
  if (old) { // one tune fades out as the next comes in
    glide(old.gain.gain, 0);
    old.source?.stop(ctx.currentTime + FADE);
    old.source = null;
  }
  const layer = { file, gain: ctx.createGain(), source: null };
  layer.gain.gain.value = 0;
  layer.gain.connect(music);
  layers[name] = layer;
  const buffer = await fetched(file);
  // Unpacked, a tune takes some 15 MB: only the one that's playing is kept.
  if (name === 'tune') delete files[file];
  if (layers[name] !== layer) return; // another was asked for meanwhile
  if (!buffer) { delete layers[name]; return; }
  layer.source = ctx.createBufferSource();
  layer.source.buffer = buffer;
  layer.source.loop = true;
  layer.source.connect(layer.gain);
  layer.source.start();
  glide(layer.gain.gain, levels(tension)[name]);
}
function balance() {
  Object.entries(layers).forEach(([name, { gain }]) => glide(gain.gain, levels(tension)[name], 1.6));
}
export function setTension(on) {
  if (tension === !!on) return;
  tension = !!on;
  if (ctx) balance();
}

const heard = () => { const { muted, music: level } = getSettings(); return !!playing && touched && !muted && level > 0 && !document.hidden; };

// Not before everything that's playing has been heard to its end.
function sleepSoon() {
  clearTimeout(sleep);
  sleep = setTimeout(() => { if (!heard()) ctx.suspend().catch(() => {}); }, Math.max(3500, (until - ctx.currentTime + 0.5) * 1000));
}

// Call after anything that decides whether there's sound: a setting, or the
// page being hidden or shown.
export function updateSound() {
  // Nothing is left half played, or the rest of it would be heard at the next tap.
  if (document.hidden || getSettings().muted) { sounding.forEach((source) => source.stop()); sounding.clear(); until = 0; }
  if (heard()) {
    if (!start()) return;
    addLayer('tune', TUNES[playing]);
    addLayer('soba', 'soba');
    addLayer('ceas', 'ceas');
    glide(music.gain, getSettings().music / 100);
  } else if (ctx) {
    if (document.hidden) { ctx.suspend().catch(() => {}); return; }
    glide(music.gain, 0);
    sleepSoon();
  }
}

// Whose music: a key of TUNES, or null for none.
export function setMusic(name) {
  if (playing === name) return;
  playing = name;
  if (!name) setTension(false);
  updateSound();
}

function answer(el) {
  // By now it has been switched, though perhaps drawn anew: then it's the old
  // one that was pressed, still showing what it was.
  if (el.matches('.acorn')) playSound((el.getAttribute('aria-checked') === 'true') === el.isConnected ? 'pornit' : 'oprit');
  else if (el.matches('.choice, .picture, .person')) playSound('bob');
  else if (el.matches('.red')) playSound('tap', 0, 0.8 + Math.random() * 0.05); // a thicker plank
  else playSound('tap');
}

export function startAudio() {
  ['pointerup', 'keydown'].forEach((type) => document.addEventListener(type, () => {
    if (touched) return;
    touched = true;
    updateSound();
    if (!getSettings().muted && start()) { Object.keys(EFFECTS).flatMap(takes).forEach(fetched); sleepSoon(); }
  }, { capture: true }));
  // Everything that can be pressed answers with the sound of what it's made
  // of, unless pressing it already made another.
  let before = 0;
  let pressed = null;
  document.addEventListener('click', (e) => { before = played; pressed = e.target.closest?.('button, a, summary'); }, { capture: true });
  window.addEventListener('click', () => { if (pressed && played === before) answer(pressed); });
  document.addEventListener('input', (e) => { if (e.target.type === 'range') playSound('treapta'); });
  document.addEventListener('visibilitychange', updateSound);
}
