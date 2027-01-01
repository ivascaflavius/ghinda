// audio.js
// Effects, the room and the music, from the files that tools/make_sounds.py
// makes. Browsers allow sound only after a tap or a key, so nothing is fetched
// before that, and the sound system sleeps whenever there's nothing to hear,
// or it keeps using the battery.

import { seasonOf } from './holidays.js';
import { getSettings } from './settings.js';
import { still } from './ui/motion.js';

const FADE = 0.9;
const REPEAT = 0.05; // the same effect again sooner than this only adds loudness

// How many different recordings there are of each, so it never sounds the same
// twice in a row.
export const EFFECTS = {
  card: 4, slam: 3, pound: 3, draw: 4, collect: 2, shuffle: 2, cut: 2, knuckles: 3, corn: 3,
  chalk: 2, drawer: 2, door: 2, scaun: 1, tap: 3, no: 1, clink: 2, purr: 1, page: 3, leaf: 2, musca: 2, toarna: 1, sorbi: 2, blid: 1, ou: 2, fitil: 1, colinda: 1,
  cotcodac: 2, gagait: 2, latrat: 2, talanga: 2, zurgalai: 2, copite: 1, clampanit: 1, pornit: 2, oprit: 2, bob: 3, putine: 2, multe: 2, cutit: 2, foiala: 2, fila: 3, treapta: 2, degete: 2, call: 1, good: 1, bad: 1, caught: 1, honest: 1,
  // The end of a game that was won, on what's played at each place.
  'gata-crisana': 1, 'gata-ardeal': 1, 'gata-banat': 1, 'gata-maramures': 1, 'gata-sibiu': 1, 'gata-harghita': 1,
};
const PITCHED = ['call', 'good', 'bad', 'caught', 'honest']; // these stay in tune, and so do the endings
// Each brings the music of their own place; the fair has a polka. There are
// three recordings of each: the tune, the same with somebody else in front, and
// a slow one. One time it's the tune and then its other self, the next time the
// slow one. Then there's a while with only what's around: even a good one tires
// if it never stops.
const REST = [8, 18]; // seconds: long enough for a sound or two from around
const FADES = { in: 3.5, out: 4, away: 1.6 }; // of a tune: as it begins, ends, or has to go
export const TUNES = { florea: 'crisana', vasile: 'ardeal', patru: 'banat', ileana: 'maramures', hans: 'sibiu', aron: 'harghita', targ: 'polca' };
export const partsOf = (place, slow) => (slow ? [`${TUNES[place]}-rar`] : [TUNES[place], `${TUNES[place]}-alt`]);

// How loud each layer is. When it's tense the music steps back, and what's
// left is the stove and the clock on the wall.
export const levels = (tense) => (tense ? { tune: 0.26, soba: 0.56, ceas: 0.42 } : { tune: 0.8, soba: 0.35, ceas: 0 });

// What's heard now and then while there's no music, a way off, and how loud.
export const AROUND = { vrabii: 0.8, cuc: 0.8, greieri: 0.8, caini: 0.8, bufnita: 0.8, vant: 0.8, zapada: 0.8, lemn: 0.7, clopot: 0.7, talanga: 0.4, latrat: 0.4, cotcodac: 0.4, gagait: 0.4, copite: 0.5, zurgalai: 0.4 };
/** Which of those there can be at a time of the day and of the year. */
export function heardAround(date, fair = false) {
  if (fair) return ['talanga', 'latrat', 'cotcodac', 'gagait', 'copite'];
  const { snow } = seasonOf(date);
  const [month, hour] = [date.getMonth() + 1, date.getHours()];
  const night = hour >= 20 || hour < 6;
  const bells = (hour >= 17 && hour < 20) || (date.getDay() === 0 && hour >= 8 && hour < 12) ? ['clopot'] : []; // for the evening, and on Sundays
  if (snow) return ['lemn', 'vant', 'zapada', night ? 'caini' : 'latrat', 'zurgalai', ...bells];
  if (night) return ['lemn', 'caini', 'bufnita', ...(month >= 6 && month <= 9 ? ['greieri', 'greieri'] : ['latrat'])];
  return ['lemn', 'vrabii', 'cotcodac', 'gagait', 'latrat', 'talanga', 'copite', ...(month >= 4 && month <= 6 ? ['cuc'] : []), ...bells];
}

/** Whose tunes, in which order. At the fair that's whoever has the table, with
 *  the polka first at the first table and then in between. Across from only one
 *  person, the player's own place takes turns with theirs. */
export function programOf({ hosts = null, at = 0, guest, people = [], from = null }) {
  if (hosts) {
    const [host, next] = [hosts[at % hosts.length], hosts[(at + 1) % hosts.length]];
    return at === 0 ? ['targ', host, next] : [host, 'targ', next];
  }
  const others = [...new Set([guest, ...people].filter((id) => TUNES[id]))];
  return others.length === 1 && TUNES[from] && from !== others[0] ? [others[0], from] : others;
}

let ctx = null;
let effects = null;
let music = null;
let room = null; // the stove, the clock and what's around
let touched = false;
let playing = false; // whether somebody's in a room now, with music or without
let program = { order: [], at: 0, fair: false }; // kept while it's paused
const visits = {}; // how many times each place had its turn
let abroad = 0; // the timer of the next sound from around
let lately = []; // the last ones there were
let resting = 0; // the timer of the silence between two tunes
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
    room = ctx.createGain();
    room.gain.value = 0;
    room.connect(limiter);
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

// What's felt as well, on a phone, in milliseconds: on, off, on. It has a setting
// of its own, so a phone without sound can still be felt.
const FELT = { pound: [28], slam: [12], no: [8, 45, 8] };
export const canFeel = () => 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches;
/** On until it's switched off, unless the device asks for less motion. */
export const feels = () => getSettings().haptics ?? !still();
export function feel(name, wait = 0) {
  if (!FELT[name] || !touched || document.hidden || !canFeel() || !feels()) return;
  setTimeout(() => navigator.vibrate(FELT[name]), wait * 1000);
}

// wait: seconds until it's heard, such as while a card is still in the air.
// rate: how fast it's played, for one that makes several notes.
// loud: of what the setting says, for something far away.
export async function playSound(name, wait = 0, rate = 0, loud = 1) {
  feel(name, wait);
  const { muted, sound } = getSettings();
  if (!touched || muted || !sound || document.hidden || !start()) return;
  played++;
  const at = ctx.currentTime + wait;
  const before = last[name];
  if (before && at - before.at < REPEAT && !rate) return;
  const others = takes(name).filter((take, i, all) => all.length === 1 || take !== before?.take);
  const take = others[Math.floor(Math.random() * others.length)];
  last[name] = { at, take };
  sleepSoon();
  const buffer = await fetched(take);
  if (!buffer || ctx.currentTime > at + 0.25) return; // too late is worse than never
  effects.gain.value = sound / 100;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  if (rate) source.playbackRate.value = rate;
  else if (!PITCHED.includes(name) && !name.startsWith('gata-')) source.playbackRate.value = 0.95 + Math.random() * 0.1;
  if (loud === 1) source.connect(effects);
  else { const far = ctx.createGain(); far.gain.value = loud; source.connect(far).connect(effects); }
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

function hushLayer(name, seconds = FADE) {
  const layer = layers[name];
  if (!layer) return;
  delete layers[name];
  clearTimeout(layer.soon);
  glide(layer.gain.gain, 0, seconds);
  layer.sources.forEach((source) => { source.onended = null; source.stop(ctx.currentTime + seconds); });
}
function newLayer(name, file, to) {
  const layer = { file, gain: ctx.createGain(), sources: [] };
  layer.gain.gain.value = 0;
  layer.gain.connect(to);
  layers[name] = layer;
  return layer;
}

// What goes round and round in the room.
async function addLayer(name, file) {
  if (layers[name]?.file === file) return;
  hushLayer(name);
  const layer = newLayer(name, file, room);
  const buffer = await fetched(file);
  if (layers[name] !== layer) return; // another was asked for meanwhile
  if (!buffer) { delete layers[name]; return; }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(layer.gain);
  source.start();
  layer.sources.push(source);
  glide(layer.gain.gain, levels(tension)[name]);
}

// Unpacked, a tune takes some 15 MB: it isn't kept, and the second part is only
// fetched when the first is nearly over.
async function part(file) {
  const buffer = await fetched(file);
  delete files[file];
  return buffer;
}
async function playTune() {
  const place = program.order[program.at % program.order.length];
  visits[place] ??= Math.floor(Math.random() * 2);
  const [first, second] = partsOf(place, visits[place]++ % 2 === 1);
  const layer = newLayer('tune', first, music);
  const buffer = await part(first);
  if (layers.tune !== layer) return;
  if (!buffer) { rest(); return; }
  // Times are on the clock of ctx, which stands still while nothing is heard.
  const start = (sound, at) => {
    const source = ctx.createBufferSource();
    source.buffer = sound;
    source.out = ctx.createGain();
    source.connect(source.out).connect(layer.gain);
    source.start(at);
    layer.sources.push(source);
    return source;
  };
  const last = (source, end) => { // dies away, and then it's quiet
    const from = Math.max(ctx.currentTime, end - FADES.out);
    source.out.gain.setValueAtTime(1, from);
    source.out.gain.linearRampToValueAtTime(0, Math.max(end, from + 0.05));
    source.onended = () => { if (layers.tune === layer) rest(); };
  };
  const one = start(buffer, ctx.currentTime);
  const end = ctx.currentTime + buffer.duration;
  glide(layer.gain.gain, levels(tension).tune, FADES.in);
  if (!second) { last(one, end); return; }
  // Each recording ends as it begins, so the other can come right after it.
  const follow = async () => {
    const left = end - ctx.currentTime - 12;
    if (left > 0.5) { layer.soon = setTimeout(follow, left * 1000); return; }
    const next = await part(second);
    if (layers.tune !== layer) return;
    if (!next || ctx.currentTime > end - 0.05) { last(one, end); if (ctx.currentTime >= end) rest(); return; }
    last(start(next, end), end + next.duration);
  };
  layer.soon = setTimeout(follow, Math.max(0, buffer.duration - 12) * 1000);
}
const between = ([a, b]) => a + Math.random() * (b - a);
function rest() {
  delete layers.tune;
  program.at++;
  // Now and then the next one is heard tuning first.
  resting = setTimeout(async () => {
    if (heard() && getSettings().music && Math.random() < 0.25) {
      const { order } = program;
      const buffer = await fetched('acordaj');
      if (buffer && heard() && program.order === order) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = 0.5;
        source.connect(gain).connect(music);
        source.start();
        sounding.add(source);
        source.onended = () => sounding.delete(source);
        await new Promise((done) => { setTimeout(done, (buffer.duration + 0.8) * 1000); });
      }
      if (program.order !== order) return; // another table by now, with a tune of its own
    }
    resting = 0;
    if (heard()) updateSound();
  }, between(REST) * 1000);
}

// Something from around, whenever there's no tune. It's asked again every few
// seconds, so that nothing has to be told when a tune begins or ends.
function listen(seconds) {
  clearTimeout(abroad);
  abroad = setTimeout(async () => {
    abroad = 0;
    if (!heard() || !getSettings().around) return;
    if (layers.tune || tension) { listen([1.5, 3.5]); return; }
    listen(program.order.length ? [6, 11] : [16, 45]);
    const all = heardAround(new Date(), program.fair).filter((name) => !lately.includes(name));
    const name = all[Math.floor(Math.random() * all.length)];
    if (name === 'bufnita' && Math.random() < 0.6) return; // seldom
    lately = [name, ...lately].slice(0, 2);
    const file = EFFECTS[name] ? takes(name)[Math.floor(Math.random() * EFFECTS[name])] : name;
    const buffer = await fetched(file);
    if (!EFFECTS[name]) delete files[file];
    if (!buffer || !heard() || layers.tune) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = AROUND[name];
    source.connect(gain).connect(room);
    source.start();
    sounding.add(source);
    source.onended = () => sounding.delete(source);
  }, between(seconds) * 1000);
}
function balance() {
  Object.entries(layers).forEach(([name, { gain }]) => glide(gain.gain, levels(tension)[name], 1.6));
}
export function setTension(on) {
  if (tension === !!on) return;
  tension = !!on;
  if (ctx) balance();
}

const heard = () => { const { muted, music: level, around } = getSettings(); return playing && touched && !muted && (level > 0 || around > 0) && !document.hidden; };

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
    const { music: level, around } = getSettings();
    if (!level || !program.order.length) hushLayer('tune', FADES.away);
    else if (!resting && !layers.tune) playTune();
    addLayer('soba', program.fair ? 'iarmaroc' : 'soba'); // people about, in place of the stove
    addLayer('ceas', 'ceas');
    if (!abroad && around) listen([5, 14]);
    glide(music.gain, level / 100);
    glide(room.gain, around / 100);
  } else if (ctx) {
    if (document.hidden) { ctx.suspend().catch(() => {}); return; }
    glide(music.gain, 0);
    glide(room.gain, 0);
    sleepSoon();
  }
}

// order: keys of TUNES, from programOf; empty for a room without music, null for
// nothing at all. The same ones go on from where they were.
export function setMusic(order) {
  const same = order?.join() === program.order.join();
  if (playing === !!order && (same || !order)) return;
  playing = !!order;
  if (order && !same) {
    program = { order, at: 0, fair: order.includes('targ') };
    clearTimeout(resting);
    resting = 0;
    if (ctx) hushLayer('tune', FADES.away);
  }
  if (!order?.length) setTension(false);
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
