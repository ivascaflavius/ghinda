// view.js
// The screen and what lies over it: one screen, and on it a dialog that may
// have others under it. Everything is drawn from the state in app.js. screens/
// and dialogs/ say what each of them shows, and main.js puts them in here.

import { T } from './text.js';
import { everything, getSettings } from './settings.js';
import { button, h, signed } from './dom.js';
import { backWatcher, createNavigation } from './navigation.js';
import { isFull } from './whole.js';
import { keepAwake } from './phone.js';
import { setMusic } from './audio.js';
import * as Updates from './updates.js';
import * as Dev from './dev.js';
import { hushHere } from './ui/notice.js';
import { applyLight } from './lamp.js';
import { lightOf } from './light.js';
import { hangRopes } from './ui/rope.js';
import { fly } from './ui/pack.js';
import { app } from './app.js';
import { tuneNow } from './flow/parties.js';
import { arrive, warmUp } from './ui/arrive.js';
import { dress, wear } from './ui/dress.js';
import { comeIn, framed, makeRoom, ribbon, rustle, sidesOf, slideOver, switches } from './ui/paper.js';

// What each of them shows, by name: a screen gives what's on it, a dialog gives
// { title, top, body, end }.
export const screens = {};
export const dialogs = {};
let opener = null; // what to give the focus back to when the dialogs close

// The leaves of a dialog. They stay on top while what's on them scrolls. When
// there are many, they go sideways.
export const tabs = (label, signs, names, now, pick) => h('div', { class: `tabs${Object.keys(signs).length > 3 ? ' many' : ''}`, role: 'group', 'aria-label': label }, Object.entries(signs).map(([id, src]) => h('button', { type: 'button', class: 'tab', 'aria-pressed': String(id === now), onclick: () => { pick(id); render(true); } },
  h('img', { src: `images/${src}.webp`, alt: '', draggable: 'false' }), h('span', {}, names[id]))));

// These are read or gone through, so they're all as high as the screen lets
// them be, and what's on top doesn't jump when the rest gets shorter.
const TALL = ['settings', 'help', 'about', 'note', 'records', 'map', 'lexicon', 'visit', 'review', 'lesson', 'story', 'locklist', 'hans', 'filed', 'pack', 'one', 'history'];

// What the screen under a dialog was made from.
let beneath = '';
const snapshot = () => `${isFull()} ${JSON.stringify(everything())}`;

// Three places for a dialog: the one that's open, the one waiting under it and
// the one that was closed and fades away, out of everybody's reach. Nothing is moved from one to the other, which would
// have all of it drawn again: the places change their names instead.
const place = (id) => document.getElementById(id);
function call(el, id) {
  el.id = id;
  el.inert = id !== 'overlay';
  if (el.inert) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
}
// What waits beneath: { dialog, made: from what was saved then }.
let lower = null;
// These say the same when somebody comes back to them, unless something was saved.
const KEEP = ['about', 'pack', 'settings', 'records', 'map', 'help', 'note'];
function lieUnder() {
  const [old, free] = [place('overlay'), place('beneath')];
  free.replaceChildren();
  call(old, 'beneath');
  call(free, 'overlay');
  lower = { dialog: app.shown, made: snapshot() };
}
// The open one goes, and what's under it is left. True if that's just what's wanted.
function letGo() {
  const [old, under_, free] = [place('overlay'), place('beneath'), place('parting')];
  if (!old.firstElementChild) return false;
  free.replaceChildren();
  call(old, 'parting');
  call(under_, 'overlay');
  call(free, 'beneath');
  const gone = old.firstElementChild;
  old.classList.toggle('onto', !!app.dialog);
  // Its own fading, not that of something in it.
  const done = (e) => {
    if (e.target !== old) return;
    old.removeEventListener('animationend', done);
    if (old.firstElementChild === gone && old.id === 'parting') old.replaceChildren();
  };
  old.addEventListener('animationend', done);
  const ready = !!app.dialog && lower?.dialog === app.dialog && KEEP.includes(app.dialog) && lower.made === snapshot();
  if (!app.dialog) under_.replaceChildren();
  return ready;
}

// A card taken out of the pack comes up from its place, and goes back there.
// Returns what to do once both dialogs are there.
function liftCard(from, to) {
  if (from === 'pack' && to === 'one') return (overlay) => fly(place('beneath').querySelector(`[data-card="${app.pack.at}"] .card`), overlay.querySelector('.stage'), true);
  if (from === 'one' && to === 'pack') return (overlay) => fly(place('parting').querySelector('.stage'), overlay.querySelector(`[data-card="${app.pack.at}"] .card`), false);
  return null;
}

// How something looks, whatever comeIn() has noted on its pictures meanwhile.
const looks = (one) => (one.outerHTML ?? one.textContent).replace(/ class="(late|here)"| (late|here)(?=")| decoding="sync"/g, '');
// The same dialog after a choice. Its sheet stays where it is and only what's on
// it is changed: made anew, a phone shows the screen beneath for a moment, until
// it has drawn all of the paper again. Returns false if it isn't there.
// calm: what looks the same may stay as well, since it does the same.
function rewrite(overlay, { title, top, body, end, calm }) {
  const sheet = app.dialog === app.shown && overlay.querySelector('.sheet');
  if (!sheet) return false;
  const [head, page, foot] = ['h2', '.scroll', '.foot'].map((one) => sheet.querySelector(`:scope > ${one}`));
  const over_ = h('div', {}, top).childNodes;
  const was = [...sheet.children].filter((one) => one !== head && one.compareDocumentPosition(page) & Node.DOCUMENT_POSITION_FOLLOWING);
  sheet.setAttribute('aria-label', title);
  if (head.textContent !== title) head.textContent = title;
  was.forEach((one) => one.remove());
  head.after(...over_);
  const now = [...h('div', {}, body).childNodes];
  const before = [...page.childNodes];
  if (calm && now.length === before.length) now.forEach((one, i) => { if (looks(one) !== looks(before[i])) before[i].replaceWith(one); });
  else page.replaceChildren(...now);
  foot.replaceChildren(...h('div', {}, end).childNodes);
  page.classList.remove('turned');
  return true;
}

// fresh: something else is shown in the same place, so start at its top.
export function render(fresh = false) {
  wear();
  const stage = document.getElementById('app');
  let overlay = place('overlay');
  const focused = document.activeElement?.textContent;
  if (app.dialog && !app.shown) opener = focused;
  const kept = stage.querySelector('.scroll')?.scrollTop ?? 0;
  // A lock that's on the table stays as it is under a dialog.
  // So does any other, unless something that was saved has changed: making it anew
  // for every dialog could be seen, one picture after another.
  const opening = app.dialog && !app.shown;
  const unchanged = app.screen === app.seen && (opening || ((app.dialog || app.shown) && snapshot() === beneath));
  const still = (app.screen === 'locks' && app.seen === 'locks') || (unchanged && app.screen !== 'play');
  if (opening || !still) beneath = snapshot();
  if (opening) hushHere(); // it would lie over the dialog's title
  if (!still && (app.screen !== 'play' || app.seen !== 'play' || !stage.contains(app.play.el))) {
    stage.replaceChildren(h('div', { class: `screen ${app.screen}`, tabindex: -1 }, screens[app.screen]()));
    dress();
    if (app.seen === app.screen && stage.querySelector('.scroll')) stage.querySelector('.scroll').scrollTop = kept;
  }
  document.documentElement.classList.toggle('old', getSettings().old);
  applyLight();
  document.documentElement.dataset.letters = getSettings().letters;
  document.documentElement.dataset.cards = getSettings().cards;
  document.documentElement.dataset.light = lightOf(new Date());
  stage.inert = !!app.dialog;
  if (app.dialog) {
    // The same dialog drawn again, after a choice: stay where the reader was.
    const swap = app.shown && app.dialog !== app.shown;
    const above = swap && app.under.at(-1) === app.shown; // or else it's what was under the other, or takes its place
    const flight = swap && liftCard(app.shown, app.dialog);
    let ready = false;
    let again = false;
    if (swap) {
      if (above) lieUnder(); else { again = lower?.dialog === app.dialog; ready = letGo(); lower = null; }
      overlay = place('overlay');
    } else if (!app.shown) place('parting').replaceChildren();
    const settled = app.dialog === app.shown || (swap && !above); // it doesn't come in: it was there all along
    if (!ready) {
    const at = (app.dialog === app.shown && !fresh) || again ? overlay.querySelector('.scroll').scrollTop : 0;
    const { title, leaves, top = leaves && tabs(...leaves), body = [], end = [button(signed('back', T.close), () => open(null), 'plaque away')], calm = false } = dialogs[app.dialog]();
    const was = app.dialog === app.shown ? switches(overlay) : null;
    const from = app.dialog === app.shown && fresh ? overlay.querySelector('.tab[aria-pressed="true"]')?.getBoundingClientRect() : null;
    if (!rewrite(overlay, { title, top, body, end, calm })) overlay.replaceChildren(h('div', { class: `backdrop${app.dialog === app.shown ? '' : ' falling'}` }, framed(`for-${app.dialog}${settled ? ' steady' : ''}${TALL.includes(app.dialog) ? ' tall' : ''}`, app.dialog, h('div', { class: `sheet ${app.dialog}${app.dialog === app.shown ? ' steady' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', {}, title), top, h('div', { class: 'scroll' }, body), h('div', { class: 'row foot' }, end)))));
    comeIn(overlay);
    overlay.querySelector('.scroll').scrollTop = at;
    if (was) slideOver(overlay, was);
    if (fresh) { const page = overlay.querySelector('.scroll'); void page.offsetWidth; page.classList.add('turned'); } // starts the animation again
    overlay.querySelectorAll(".many > [aria-pressed='true'], .shelf > [aria-pressed='true']").forEach((one) => {
      const row = one.parentNode;
      row.scrollLeft = one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2;
      if (row.matches('.shelf')) sidesOf(row);
    });
    if (from) ribbon(overlay.querySelector('.tab[aria-pressed="true"]'), from);
    }
    if (flight) flight(overlay);
  } else { letGo(); lower = null; }
  makeRoom();
  hangRopes();
  const closed = app.shown && !app.dialog;
  if (app.dialog && app.dialog !== app.shown) Dev.opened(app.dialog, overlay);
  const same = app.screen === app.seen;
  if (!same) { app.arrived = arrive(stage.firstElementChild); Dev.opened(app.screen, stage, app.arrived); }
  if (app.screen !== 'chest') { app.room?.leave(); app.room = null; }
  if (app.screen !== 'locks') { app.board?.stop(); app.board = null; }
  rustle(fresh);
  app.shown = app.dialog;
  app.seen = app.screen;
  // Redrawing replaces the button that was just used, so hand the focus on.
  const buttons = [...(app.dialog ? overlay : stage).querySelectorAll('button, a')];
  const wanted = closed ? opener : focused;
  const next = (same || app.dialog) && wanted && buttons.find((b) => b.textContent === wanted);
  (next || (app.dialog ? buttons.at(-1) : document.querySelector('.screen'))).focus({ preventScroll: true });
  keepAwake(app.screen === 'play' && !app.dialog ? 5 : 0);
  setMusic(tuneNow());
  if (app.screen !== 'play' && document.readyState === 'complete') warmUp();
  navigation.refresh();
}

// The map lies on the chest, so going to one is going to both.
export function go(next) {
  if (next === 'map') app.atlas = 'map';
  if (next === 'cover') Updates.lookForUpdate();
  app.screen = next === 'map' ? 'chest' : next;
  app.dialog = next === 'map' ? 'map' : null;
  app.under = [];
  render();
}
// Closing goes back to the dialog beneath, if there was one.
export function open(next) {
  app.dialog = next ?? app.under.pop() ?? null;
  if (app.dialog) app.play?.pause();
  render();
  if (!app.dialog) { app.play?.resume(); document.querySelector('.cutie.opened')?.classList.remove('opened'); }
}
export function closeAll() { app.under = []; app.dialog = null; render(); document.querySelector('.cutie.opened')?.classList.remove('opened'); app.play?.free(); }
export function over(next) { app.under.push(app.dialog); app.dialog = next; render(); }
// Places and words are leaves of the map, wherever they're opened from. Only
// during a game are the words by themselves.
export function readIn(leaf) {
  if (app.screen === 'play') { over(leaf); return; }
  app.atlas = leaf;
  const at = app.under.indexOf('map');
  if (app.dialog !== 'map' && at < 0) { over('map'); return; }
  if (at >= 0) app.under.length = at;
  app.dialog = 'map';
  render(true);
}
export function pause() {
  app.shared = null;
  if (app.screen !== 'play' || app.dialog === 'pause' || (app.dialog && app.dialog !== 'round')) return;
  if (app.dialog) over('pause'); else open('pause');
}

const navigation = createNavigation({
  where: () => ({ screen: app.screen, dialog: app.dialog }),
  act: (action) => {
    if (action === 'pause') pause();
    else if (['cover', 'chest', 'map', 'setup'].includes(action)) go(action);
    else open(null);
  },
  Watcher: Dev.without('istoric') ? null : backWatcher(),
});
