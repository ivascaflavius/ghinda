// franceze.js
// The same games with French-suited cards. The cards keep their names inside:
// 'ghinda-4' is the king of clubs, so rules, saved games and links don't know
// the difference. Only pictures and words do, and the words are put into the
// other pack's here, phrase by phrase.

import { getSettings } from './settings.js';
import { language } from './text.js';
import { rankOf } from './deck.js';

export const isFrench = () => getSettings().pack === 'franceze';
const FOLDER = { true: 'franceze', false: 'cards' };
/** Where a card's picture is. Popa is the same in both. */
export const pictureOf = (card, french = isFrench()) => `images/${FOLDER[french && card !== 'popa']}/${card}.webp`;
export const largeOf = (card, french = false) => `images/${french && card !== 'popa' && !card.startsWith('verso') ? 'mari-franceze' : 'mari'}/${card}.webp`;
export const signImage = (suit, french = isFrench()) => `images/${FOLDER[french]}/semn-${suit}.webp`;
const LETTERS = { 4: 'K', 3: 'Q', 2: 'J' };
/** What stands for a rank where there's only room for a letter. */
export const letterOf = (rank, french = isFrench()) => (rank === 'as' ? 'A' : (french && LETTERS[rank]) || rank);

// Whole phrases first: a queen is a she in Romanian, and what's said about a
// treiar has to follow. Then the names themselves.
const PHRASES = [
  ['Pătrarul e craiul călare. Treiarul are semnul sus, doiarul îl are jos.', 'Popa e K, dama e Q, iar valetul e J.'],
  ['ni se trec 40 de puncte. Asul și zecele s-au dus, deci nu-l mai poate lua nimeni', 'ni se trec 40 de puncte. Asul și zecele s-au dus, deci n-o mai poate lua nimeni'],
  ['Am pus treiarul de ghindă peste al tău', 'Am pus dama de treflă peste a ta'],
  ['Acum zic treiar. Toți patru', 'Acum zic damă. Toate patru'],
];
const AFTER = [
  [/(dama de \S+) de ce li l-ai dat/i, '$1 de ce li-ai dat-o'],
  [/(dama de \S+) mai bine-l țineai/i, '$1 mai bine o țineai'],
  [/(dama de \S+\?) Îl luară ei/i, '$1 O luară ei'],
];
const NAMES = [
  ['pătrarul', 'KING_THE'], ['pătrarii', 'KINGS_THE'], ['pătrari', 'KINGS'], ['pătrar', 'KING'],
  ['un treiar', 'o damă'], ['treiarul', 'dama'], ['treiarii', 'damele'], ['treiari', 'dame'], ['treiar', 'damă'],
  ['doiarul', 'valetul'], ['doiarii', 'valeții'], ['doiari', 'valeți'], ['doiar', 'valet'],
  ['ghindă', 'treflă'], ['ghinda', 'trefla'], ['verde', 'pică'], ['roșu', 'cupă'], ['dubă', 'caro'],
];
// At Popa prostu' four "popi" beside the Popa nobody wants would be a muddle.
const KINGS = { popă: { KING: 'popă', KING_THE: 'popa', KINGS_THE: 'popii', KINGS: 'popi' }, rege: { KING: 'rege', KING_THE: 'regele', KINGS_THE: 'regii', KINGS: 'regi' } };
const upper = (word) => word[0].toUpperCase() + word.slice(1);
const RULES = Object.fromEntries(Object.entries(KINGS).map(([king, words]) => [king, NAMES.flatMap(([from, to]) => {
  const now = words[to] ?? to;
  return [[from, now], [upper(from), upper(now)]].map(([a, b]) => [new RegExp(`(?<!\\p{L})${a}(?!\\p{L})`, 'gu'), b]);
})]));
// In English the king is a king in both, and nothing has a gender.
const ENGLISH = [
  ['The king is the one on horseback. The ober has his sign at the top, the unter has it at the bottom', 'The king is K, the queen is Q and the jack is J'],
  ...[['an ober', 'a queen'], ['an unter', 'a jack'], ['obers', 'queens'], ['unters', 'jacks'], ['ober', 'queen'], ['unter', 'jack'], ['acorns', 'clubs'], ['leaves', 'spades'], ['bells', 'diamonds']]
    .flatMap(([from, to]) => [[from, to], [upper(from), upper(to)]].map(([a, b]) => [new RegExp(`(?<!\\p{L})${a}(?!\\p{L})`, 'gu'), b])),
];
export function inFrench(text, king = 'popă', tongue = language) {
  let out = text;
  if (tongue === 'en') ENGLISH.forEach(([from, to]) => { out = out.replace(from, to); });
  PHRASES.forEach(([from, to]) => { out = out.replace(from, to); });
  RULES[king].forEach(([from, to]) => { out = out.replace(from, to); });
  AFTER.forEach(([from, to]) => { out = out.replace(from, to); });
  return out;
}
const all = (what, king) => {
  if (typeof what === 'string') return inFrench(what, king);
  if (Array.isArray(what)) return what.map((one) => all(one, king));
  if (what && typeof what === 'object') return Object.fromEntries(Object.entries(what).map(([k, v]) => [k, all(v, king)]));
  return what;
};

// Where cards are spoken of. The rest has its own green and red.
export const PARTS = ['suits', 'ranks', 'card', 'raboj', 'lesson', 'hints', 'review', 'hans', 'games', 'table', 'mateSays', 'chibit'];
const NOT_WORDS = new Set(['cards']); // the cards shown beside a rule
let kept = null; // [the object, its key, what it held, whether it's about Popa]
function keep(T) {
  kept = [];
  const go = (holder, key, popa) => {
    const value = holder[key];
    if (NOT_WORDS.has(key) && Array.isArray(value)) return;
    if (value && typeof value === 'object') Object.keys(value).forEach((one) => go(value, one, popa || one === 'popa'));
    else kept.push([holder, key, value, popa]);
  };
  PARTS.forEach((part) => go(T, part, false));
}
/** Puts the words into the pack that's chosen, or back. atPopa: that's the
 *  game on the table. The objects stay the same, since others hold on to them. */
export function wearWords(T, french = isFrench(), atPopa = false) {
  if (!kept) { if (!french) return; keep(T); }
  kept.forEach(([holder, key, value, popa]) => {
    const king = popa || atPopa ? 'rege' : 'popă';
    if (!french) holder[key] = value;
    else if (typeof value === 'string') holder[key] = inFrench(value, king);
    else if (typeof value === 'function') holder[key] = (...given) => all(value(...given), king);
  });
}
/** A card's name in either pack, whichever is worn. */
export function nameIn(T, card, french) {
  const plain = kept?.find(([holder, key]) => holder === T && key === 'card')[2] ?? T.card;
  const name = plain(card.slice(0, card.indexOf('-')), rankOf(card));
  return french ? inFrench(name) : name;
}

/** Pictures that are already on the page, after the other pack was chosen. */
export function redress(root) {
  root.querySelectorAll('img').forEach((img) => {
    const found = img.getAttribute('src')?.match(/^images\/(?:cards|franceze)\/((?:semn-)?(?:ghinda|verde|rosu|duba)(?:-\w+)?)\.webp$/);
    if (!found || img.closest('[data-own-pack]')) return;
    const next = `images/${FOLDER[isFrench()]}/${found[1]}.webp`;
    if (img.getAttribute('src') !== next) img.setAttribute('src', next);
    const letter = img.parentNode.querySelector(':scope > .sign > b');
    if (letter) letter.textContent = letterOf(rankOf(found[1]));
  });
}
