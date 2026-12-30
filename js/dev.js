// dev.js
// For finding out what's wrong on somebody's own device: what the game is doing
// just now, over the screen, and switches that leave one thing out at a time.
// Turned on by tapping the version in About seven times, which leaves a button
// there, and off by tapping it once more. Does nothing until then.

import { AROUND, missed, paceOf } from './frames.js';
import { h } from './dom.js';
import { T } from './text.js';
import { load, save } from './settings.js';
import { APP_VERSION } from './version.js';
import * as Updates from './updates.js';

const KEPT = 40;
const REST = 3000; // with nothing going on for this long, nothing is measured either
const state = { on: false, off: [], board: { open: false, up: 0 }, ...load('dev') };
const log = []; // what was opened and how long it took, the newest last
const frames = { fps: 0, screen: 0, lost: 0, longest: 0 };
let queue = () => null; // what's still being fetched
let el = null;
let tapped = 0;
let ticking = false;

export const SWITCHES = ['istoric', 'umbre', 'animatii', 'straturi', 'fundal', 'cadre'];
export const isDev = () => state.on;
/** Whether something is left out, to see if it's at fault. */
export const without = (what) => state.on && state.off.includes(what);

const note = (text) => { log.push(`${new Date().toTimeString().slice(0, 8)} ${text}`); if (log.length > KEPT) log.shift(); };
const megabytes = (bytes) => Math.round(bytes / 1048576);

// What's moved from here isn't stopped by the styles: cards in the air, whoever
// walks past outside. They still arrive, only at once.
const { animate } = Element.prototype;
function hurry(on) {
  Element.prototype.animate = on ? function (steps, how) { return animate.call(this, steps, { ...(typeof how === 'object' ? how : {}), duration: 1, delay: 0, endDelay: 0, iterations: 1 }); } : animate;
}

function apply() {
  const { classList } = document.documentElement;
  ['umbre', 'animatii', 'straturi'].forEach((what) => classList.toggle(`no-${what}`, without(what)));
  hurry(without('animatii'));
  if (state.on && !el) {
    el = board();
    document.body.append(el);
    write();
  } else if (!state.on) { el?.remove(); el = null; }
  wake();
}

// Counting asks for a new picture of the page sixty times a second, for as long as
// it goes on. That kept the screen at work when nothing moved, and showed every
// half-drawn page. So it only goes on while something happens.
let until = 0;
function wake() {
  until = performance.now() + REST;
  if (state.on && !without('cadre') && !ticking) { ticking = true; requestAnimationFrame(tick); }
}
const moving = () => document.getAnimations().some((one) => one.playState === 'running');

// A slate with what's going on: one line, and all that was written down once it's
// opened. Pulled by its top it goes up or down, out of the way of what's under it.
let head;
let text;
function board() {
  text = h('pre', { tabindex: 0 });
  let from = null;
  const place = () => { state.board.up = Math.max(0, Math.min(state.board.up, innerHeight - 90)); el.style.setProperty('--up', `${state.board.up}px`); };
  head = h('button', { type: 'button', 'aria-expanded': String(state.board.open),
    onpointerdown: (e) => { from = { y: e.clientY, up: state.board.up, moved: false }; head.setPointerCapture(e.pointerId); },
    onpointermove: (e) => {
      if (!from || (!from.moved && Math.abs(e.clientY - from.y) < 8)) return;
      from.moved = true;
      state.board.up = from.up + from.y - e.clientY;
      place();
    },
    onclick: () => {
      const { moved } = from ?? {};
      from = null;
      if (!moved) {
        state.board.open = !state.board.open;
        el.classList.toggle('open', state.board.open);
        head.setAttribute('aria-expanded', String(state.board.open));
        write();
        text.scrollTop = text.scrollHeight;
      }
      save('dev', state);
    } });
  return h('div', { id: 'dev', class: state.board.open ? 'open' : '', style: `--up: ${state.board.up}px` }, head, text);
}
// Only what's different is written: the page isn't drawn again for the same words.
function write() {
  if (!el || document.hidden) return;
  // Closed it's as small as can be, or it would lie over the buttons.
  const first = without('cadre') ? APP_VERSION : ticking ? `${frames.fps} fps` : T.dev.rests;
  if (head.textContent !== first) head.textContent = first;
  if (!state.board.open) return;
  const all = [...lines(), ...log].join('\n');
  if (text.textContent === all) return;
  const atEnd = text.scrollHeight - text.scrollTop - text.clientHeight < 8;
  text.textContent = all;
  if (atEnd) text.scrollTop = text.scrollHeight;
}

let gaps = [];

let before = 0;
let second = { from: 0, n: 0 };
function tick(now) {
  if (!state.on || without('cadre')) { ticking = false; before = 0; gaps = []; frames.fps = 0; return; }
  const gap = before ? now - before : 0;
  before = now;
  second.n++;
  // A page that was hidden isn't a page that was slow.
  if (gap > 1000) { second = { from: now, n: 0 }; gaps = []; }
  else if (gap) {
    if (gap > 100) note(`cadru lung ${Math.round(gap)} ms`);
    gaps = [...gaps, gap].slice(-AROUND);
    if (gaps.length === AROUND) {
      frames.screen = paceOf(gaps);
      const late = missed(gaps);
      frames.lost += late;
      if (late) frames.longest = Math.max(frames.longest, Math.round(gaps[AROUND >> 1]));
    }
  }
  if (now > until) {
    if (!moving()) { ticking = false; before = 0; gaps = []; second = { from: 0, n: 0 }; return; }
    until = now + 1000;
  }
  if (now - second.from >= 1000) { frames.fps = Math.round(second.n * 1000 / (now - second.from)); second = { from: now, n: 0 }; }
  requestAnimationFrame(tick);
}

const painted = () => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); });
/** Something was opened: how long since the tap until it's drawn, and until its
 * pictures are there. ready: what a screen waits for, before it shows itself. */
export async function opened(name, root, ready = null) {
  if (!state.on) return;
  wake();
  const from = performance.now() - tapped < 1000 ? tapped : performance.now();
  const since = () => Math.round(performance.now() - from);
  const built = since();
  await painted();
  const drawn = since();
  await Promise.all([ready, ...[...root.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))]);
  note(`${name}: construit ${built}, desenat ${drawn}, cu poze ${since()} ms`);
}

function lines() {
  const left = queue();
  const { shown, step } = Updates.workerNow();
  return [
    `${APP_VERSION}  ${without('cadre') ? '' : `${frames.fps} fps  ecran ${frames.screen} Hz  pierdute ${frames.lost}  max ${frames.longest} ms`}`,
    `poze ${left ? `${left.done}/${left.all}` : '-'}  sw ${shown}${step ? ` ${step}` : ''}`,
    `${performance.memory ? `js ${megabytes(performance.memory.usedJSHeapSize)} MB  ` : ''}elemente ${document.getElementsByTagName('*').length}`,
    ...(state.off.length ? [`fără: ${state.off.join(', ')}`] : []),
  ];
}

function graphics() {
  const gl = document.createElement('canvas').getContext('webgl');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '-';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}

/** Everything worth sending to whoever looks into it. */
export async function report() {
  const { usage = 0, quota = 0 } = await navigator.storage?.estimate?.().catch(() => ({})) ?? {};
  const mode = ['fullscreen', 'standalone', 'browser'].find((one) => matchMedia(`(display-mode: ${one})`).matches);
  return [
    `Ghindă ${APP_VERSION}, ${await Updates.builds()}`,
    navigator.userAgent,
    `ecran ${innerWidth}×${innerHeight} la ${devicePixelRatio}, ${mode}, placă ${graphics()}`,
    `procesoare ${navigator.hardwareConcurrency}, memorie ${navigator.deviceMemory ?? '-'} GB, rețea ${navigator.connection?.effectiveType ?? '-'}, stocare ${megabytes(usage)} din ${megabytes(quota)} MB`,
    `înapoi: ${'CloseWatcher' in window ? 'CloseWatcher' : 'fără CloseWatcher'}`,
    ...lines().slice(0, state.off.length ? 4 : 3),
    ...log,
  ].join('\n');
}

export function setDev(on) { state.on = on; save('dev', state); apply(); }
export function leaveOut(what, out) {
  state.off = out ? [...state.off, what] : state.off.filter((one) => one !== what);
  save('dev', state);
  apply();
}

let taps = 0;
let last = 0;
/** A tap on the version. The seventh quick one turns it on, and any later one
 * turns it off, unless it's only the end of the same tapping. */
export function knock() {
  const now = performance.now();
  const quick = now - last < 700;
  last = now;
  if (state.on) {
    if (quick) return false;
    taps = 0;
    setDev(false);
    return true;
  }
  taps = quick ? taps + 1 : 1;
  if (taps < 7) return false;
  setDev(true);
  return true;
}

// left() -> { done, all }: the pictures that are fetched behind the screen.
export function startDev(left) {
  queue = left;
  addEventListener('pointerdown', wake, { capture: true, passive: true });
  addEventListener('pointerup', () => { tapped = performance.now(); wake(); }, { capture: true, passive: true });
  apply();
  setInterval(write, 500);
}
export const devSwitches = (acorn, redraw) => SWITCHES.map((what) => acorn(T.dev.signs[what], T.dev.switches[what][0], without(what), (on) => { leaveOut(what, on); redraw(); }, T.dev.switches[what][1]));
