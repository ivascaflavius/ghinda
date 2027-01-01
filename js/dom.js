// dom.js
// Making elements, and the few shared pieces of the screens.

import { T } from './text.js';
import { rankOf, suitOf } from './deck.js';
import { currentBack } from './progress.js';
import { letterOf, isFrench, pictureOf, signImage } from './franceze.js';

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) el.addEventListener(name.slice(2), value);
    else el.setAttribute(name, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c || c === 0));
  return el;
}
export const button = (label, onclick, kind = '') => h('button', { type: 'button', class: `btn ${kind}`, onclick }, label);
export const part = (cls, ...children) => h('div', { class: cls }, ...children);
export const link = (label, href) => h('a', { class: 'btn quiet', href, target: '_blank', rel: 'noopener' }, label);

export const cardName = (card) => (card === 'popa' ? T.popa : T.card(suitOf(card), rankOf(card)));
export const suitImage = (suit, alt = '') => h('img', { class: 'suit', src: signImage(suit), alt, draggable: 'false' });

// What's drawn on a card. The large sign in the corner only shows where the
// table asks for it.
// french: which pack it's from, if not the one that's played with.
export const cardFace = (card, alt = cardName(card), french = isFrench()) => [
  h('img', { src: pictureOf(card, french), alt, draggable: 'false', width: 320, height: 520 }),
  card !== 'popa' && h('span', { class: 'sign', 'aria-hidden': 'true' }, h('b', {}, letterOf(rankOf(card), french)), h('img', { class: 'suit', src: signImage(suitOf(card), french), alt: '', draggable: 'false' })),
  h('i', { class: `age age-${[...card].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 6}` }), // how worn it is
];
export const backImage = (id) => `images/cards/verso-${id}.webp`;
export const cardBack = () => h('img', { class: 'back', src: backImage(currentBack()), alt: '', draggable: 'false', width: 320, height: 520 });

// Something left lying about. Only to look at.
export const prop = (name, cls = '', folder = 'things') => h('img', { class: `prop ${name} ${cls}`, src: `images/${folder}/${name}.webp`, alt: '', draggable: 'false' });

// Standing on something, with its shadow.
export const stands = (name, onclick) => { const el = h('span', { class: `stands ${name}` }, prop(name)); el.onclick = onclick ?? null; return el; }; // not on the picture, which can't be touched

// A little picture before the words on a button.
// The same thing has the same picture on every button.
const SIGNS = {
  back: 'icons/usa', play: 'icons/carti', again: 'maini/toate', help: 'icons/carte', settings: 'icons/cheie', about: 'despre/pergament', install: 'setari/casa',
  chest: 'raboj/toate', send: 'setari/vorba', fine: 'maini/cred', locks: 'despre/lacat', hint: 'setari/indicii', next: 'maini/minti', keep: 'raboj/inchis', take: 'things/cutie-deschisa',
  news: 'setari/litere', dev: 'despre/scule', restart: 'setari/viteza', box: 'things/cutie', elsewhere: 'harta/busola', home: 'setari/casa', fair: 'targ/ghinda-aur', stool: 'things/scaunel',
};
export const signed = (name, label) => [h('img', { class: 'sign-of', src: `images/${name.includes('/') ? name : SIGNS[name] ?? `icons/${name}`}.webp`, alt: '', draggable: 'false' }), label];

// A minus as wide as the plus.
export const minus = (n) => String(n).replace('-', '−');

export const corn = () => h('img', { class: 'corn', src: 'images/things/bob.webp', alt: T.corn, draggable: 'false' });
