// The French-suited pack: other pictures and other words for the same cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/text.js';
import { DECK_32, SUITS } from '../js/deck.js';
import { IDS } from '../js/ai/characters.js';
import { PARTS, inFrench, largeOf, letterOf, nameIn, pictureOf, signImage, wearWords } from '../js/franceze.js';

const here = (path) => existsSync(new URL(`../${path}`, import.meta.url));
const flat = (v, path = '') => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => flat(x, `${path}.${k}`)) : [[path, v]]);
const OLD = /(?<!\p{L})(pătrar|treiar|doiar|ghind[ăa]|verde|roșu|dub[ăa])/iu;

test('every card and sign is there in the other pack', () => {
  for (const card of DECK_32) for (const path of [pictureOf(card, true), largeOf(card, true), pictureOf(card, false), largeOf(card, false)]) assert.ok(here(path), path);
  for (const suit of SUITS) assert.ok(here(signImage(suit, true)), suit);
  assert.equal(pictureOf('popa', true), 'images/cards/popa.webp');
  assert.deepEqual(['as', '10', '4', '3', '2', '7'].map((rank) => letterOf(rank, true)), ['A', '10', 'K', 'Q', 'J', '7']);
  assert.equal(letterOf('4', false), '4');
});

test('no word of the old pack is left in what is said about the cards, and all of them come back', () => {
  const before = new Map(PARTS.flatMap((part) => flat(T[part], part)));
  wearWords(T, true);
  for (const part of PARTS) for (const [path, value] of flat(T[part], part)) {
    if (typeof value !== 'string' || path.includes('.cards.')) continue;
    assert.doesNotMatch(value, OLD, `${path}: ${value}`);
    assert.doesNotMatch(value, /KING|undefined| un damă|toți patru damele/, `${path}: ${value}`);
  }
  assert.equal(T.card('ghinda', '4'), 'Popă de treflă');
  assert.equal(nameIn(T, 'duba-3', true), 'Damă de caro');
  assert.equal(nameIn(T, 'duba-3', false), 'Treiar de dubă');
  assert.equal(T.review.instead('rosu-2'), 'Eu aș fi dat valetul de cupă.');
  assert.equal(T.table.follow('verde'), 'Trebuie să dai pică');
  assert.equal(T.games.american.table.fits('verde', '3'), 'Dai pică, o damă sau un șeptar');
  for (const id of IDS) for (const rank of ['4', '3', '2']) for (const how of ['bine', 'rau']) {
    const said = T.mateSays[id][how](`rosu-${rank}`);
    assert.doesNotMatch(said, OLD, said);
    if (rank === '3') assert.doesNotMatch(said, /l-ai dat|bine-l|Îl luară/, said);
  }
  wearWords(T, true, true);
  assert.equal(T.card('ghinda', '4'), 'Rege de treflă');
  wearWords(T, false);
  for (const part of PARTS) for (const [path, value] of flat(T[part], part)) assert.equal(value, before.get(path), path);
});

test('at Popa prostu\' the kings are never called popi', () => {
  assert.equal(inFrench('Sunt 17 cărți: așii, pătrarii, treiarii, doiarii și Popa.', 'rege'), 'Sunt 17 cărți: așii, regii, damele, valeții și Popa.');
  wearWords(T, true);
  const about = flat(T.games.popa).filter(([, value]) => typeof value === 'string').map(([, value]) => value).join(' ');
  assert.doesNotMatch(about, /\bpopii|popă/);
  wearWords(T, false);
});

test('there is somebody on every picture of the other pack', () => {
  for (const suit of SUITS) for (const rank of ['4', '3', '2']) assert.equal(T.pack.french.who[`${suit}-${rank}`].length, 2);
});
