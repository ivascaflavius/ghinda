// ui/parts.js
// The small parts that screens and dialogs are put together from.

import { T } from '../text.js';
import { getSettings, saveSettings } from '../settings.js';
import { DRAWERS } from '../kinds.js';
import { button, cardFace, h, part } from '../dom.js';
import { signsOn } from '../play.js';
import { isFull, setFull } from '../whole.js';
import { spoken } from '../tongue.js';
import { pictureOf, redress } from '../franceze.js';
import { render } from '../view.js';
import { explained } from '../flow/saved.js';
import { wear } from './dress.js';
import { sidesOf } from './paper.js';

const toggle = (label, on, change) => {
  const el = button(label, change, 'choice');
  el.setAttribute('aria-pressed', String(on));
  return el;
};
export const choices = (label, options, chosen, pick) => h('div', { class: 'choices later', role: 'group', 'aria-label': label },
  h('p', { class: 'label' }, label),
  part('row', Object.entries(options).map(([id, text]) => toggle(text, String(id) === String(chosen), () => pick(id)))));

export const signOf = (name) => h('img', { class: 'sign-for', src: `images/${name.includes('/') ? name : `setari/${name}`}.webp`, alt: '', draggable: 'false' });
export const shortName = (name) => name.split(' ').at(-1); // Vasile, not badea Vasile

// By the title: four corners pointing out, or in once it's there.
export function fullToggle() {
  const el = h('button', { type: 'button', class: 'full-toggle', 'aria-pressed': String(isFull()), 'aria-label': T.setting.full, title: T.setting.full, onclick: () => setFull(!isFull()) });
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${isFull() ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6' : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6'}"/></svg>`;
  return el;
}

// One line of the settings: what it's about, and under it what there is to choose.
const named = (label, note) => h('span', { class: 'label' }, label, note && h('small', {}, note));
export const setting = (sign, label, what, note) => h('div', { class: 'setting', role: 'group', 'aria-label': label }, signOf(sign), named(label, note), what);
// Yes or no: an acorn in a groove. The word is drawn by the styles, so what the
// button is called never changes and it keeps the focus.
export const acorn = (sign, label, on, change, note) => h('button', { type: 'button', class: 'setting acorn', role: 'switch', 'aria-checked': String(!!on), onclick: () => change(!on) }, signOf(sign), named(label, note), h('i', { 'data-word': on ? T.setting.yes : T.setting.no }));
export const planks = (options, now, pick) => part('row', Object.entries(options).map(([id, text]) => toggle(text, String(id) === String(now), () => pick(id))));
// Chosen by how they look. face: a card drawn as it is at the table, in place of a picture.
export const pictures = (sign, label, options, now, pick) => setting(sign, label, part('pictures', options.map(({ id, text, src, face, cls = '' }) => h('button', { type: 'button', class: `picture ${cls}`, 'aria-pressed': String(id === now), onclick: () => pick(id) },
  face, src && h('img', { src, alt: '', draggable: 'false' }), h('span', {}, text)))));
// Which pack, and whether its cards have large signs. Asked on the first visit
// and in the settings. after: what else has to be drawn again.
export const packs = (after = () => {}) => pictures('icons/carti', T.setting.pack, Object.entries(T.pack.decks).map(([id, text]) => ({ id, text, src: pictureOf('verde-3', id === 'franceze'), cls: 'back-of' })), getSettings().pack, (id) => {
  saveSettings({ pack: id });
  wear();
  redress(document.getElementById('app'));
  after();
  render();
});
export const corners = (after = () => {}) => pictures('semne', T.setting.signs, Object.entries(T.setting.corners).map(([id, text]) => ({ id: id === 'mari', text, cls: 'back-of', face: h('span', { class: `card${id === 'mari' ? ' signs' : ''}` }, cardFace('rosu-2', '')) })), signsOn(), (on) => { saveSettings({ signs: on }); after(); render(); });
// What stands beside each rule. An ace and a two say it best themselves.
export const RULE_SIGNS = { target: 'raboj/prima', pace: 'viteza', bidAfter: 'icons/carti', maxBid: 'raboj/licitatie', mustBeat: 'raboj/patruzeci', callOn: 'vorba', leadByTwo: 'raboj/serie', drawUntil: 'atingere', sayLast: 'vorba', toTheEnd: 'raboj/toate', sameRank: 'icons/carti', aceSkips: 'cards/verde-as', twosDraw: 'cards/rosu-2', gathered: 'taiat', onSnow: 'cards/verso-hans', double: 'icons/carti' };

// A game as a small drawer without its plate: its name is written beside it.
export const pictured = (id) => `chest/joc-${id === 'popa' ? id : DRAWERS.indexOf(id) + 1}`;

export const aboutSign = (name, folder = 'despre') => h('img', { class: 'sign-of', src: `images/${folder}/${name}.webp`, alt: '', draggable: 'false' });

// What a leaf is divided into: words in one row, the open one underlined. When
// there are many, they go sideways, with a mark on the side where there's more.
export const shelf = (label, names, now, pick) => part('shelf-of', h('div', { class: 'shelf', role: 'group', 'aria-label': label, onscroll: (e) => sidesOf(e.target) }, Object.entries(names).map(([id, name]) => h('button', { type: 'button', 'aria-pressed': String(id === now), onclick: () => pick(id) }, name))));
// Comes after the last line of something worth reading. Whoever stays there for
// a moment has read it, or has at least gone through all of it.
export const readUp = (done) => {
  const end = h('span', { class: 'read-up', 'aria-hidden': 'true' });
  let wait = 0;
  const watch = new IntersectionObserver(([{ isIntersecting }]) => {
    clearTimeout(wait);
    if (isIntersecting) wait = setTimeout(() => { watch.disconnect(); if (end.isConnected) done(); }, 1200);
  });
  watch.observe(end);
  return end;
};

// Room for two pages side by side, as in css/wide.css.
export const isWide = () => matchMedia('(min-width: 1200px) and (min-height: 640px)').matches;

// A line of somebody's, with what it means under it if it's in their own language.
export function inTongue(id, line) {
  const { text, means, hidden, lang } = spoken(id, line);
  if (hidden) {
    const el = h('span', {}, h('button', { type: 'button', class: 'sealed', onclick: () => { el.replaceChildren(h('span', { lang: lang ?? null }, text), h('small', { class: 'means', role: 'status' }, hidden)); explained(); } }, h('span', { lang: lang ?? null }, text)));
    return el;
  }
  return h('span', {}, h('span', { lang: lang ?? null }, text), means && h('small', { class: 'means' }, means));
}
