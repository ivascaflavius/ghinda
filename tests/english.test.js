// The other language: who gets it, and that it has the same shape as Romanian.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseLanguage } from '../js/language.js';
import { en } from '../js/text/en.js';
import { ro } from '../js/text/ro.js';
import { PARTS, inFrench } from '../js/franceze.js';

test('what was chosen wins, then Romanian anywhere on the device', () => {
  const pick = chooseLanguage;
  assert.equal(pick({ chosen: 'en', languages: ['ro-RO'], clock: 'Europe/Bucharest' }), 'en');
  assert.equal(pick({ chosen: 'ro', languages: ['de'] }), 'ro');
  assert.equal(pick({ languages: ['en-US', 'ro'] }), 'ro');
  assert.equal(pick({ languages: ['en-US'], clock: 'Europe/Bucharest' }), 'ro');
  assert.equal(pick({ languages: ['en-US'], clock: 'Europe/Chisinau' }), 'ro');
  assert.equal(pick({ languages: ['en-US'], clock: 'Europe/London' }), 'en');
  assert.equal(pick({ languages: ['rom', 'de'], clock: 'Europe/Berlin' }), 'en');
});

const ONLY_ENGLISH = /^(dealMeans|games\.\w+\.named)$/;
const compare = (a, b, path, bad) => {
  if (b === undefined) { if (!ONLY_ENGLISH.test(path)) bad.push(`${path}: only in English`); return; }
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) { bad.push(`${path}: another kind`); return; }
  if (typeof a === 'function') { if (a.length > b.length) bad.push(`${path}: asks for more`); return; }
  if (path.startsWith('words.') && Array.isArray(a)) return; // each has words of its own
  if (Array.isArray(a) && a.length !== b.length) bad.push(`${path}: ${a.length} and not ${b.length}`);
  if (a && typeof a === 'object') Object.keys(a).forEach((key) => compare(a[key], b[key], path ? `${path}.${key}` : key, bad));
};
test('English has the shape of Romanian', () => {
  const bad = [];
  compare(en, ro, '', bad);
  assert.deepEqual(bad, []);
});

// The same in both, so only written in Romanian.
const SAME = [/^title$/, /^deal$/, /^popa$/, /^setup\.start$/, /^daily\.play$/, /^games\.\w+\.name$/, /^people\.\w+\.(name|place|short)$/, /^news\.version$/, /^setting\.languages$/, /^dev\.signs$/,
  /^table\.(scoreSpoken|bidOf|played)$/];
test('nothing is left in Romanian by accident', () => {
  const missing = [];
  const look = (a, b, path) => Object.keys(b).forEach((key) => {
    const at = path ? `${path}.${key}` : key;
    if (a[key] === undefined) { if (!SAME.some((one) => one.test(at))) missing.push(at); } else if (b[key] && typeof b[key] === 'object' && !Array.isArray(b[key])) look(a[key], b[key], at);
  });
  look(en, ro, '');
  assert.deepEqual(missing, []);
});

test('every word in the English lexicon is said by somebody', () => {
  const said = new Set(Object.values(en.people).flatMap(({ lines }) => Object.values(lines).flat()).join(' ').toLowerCase().match(/[a-záéüăâîșț]+/g));
  const unsaid = en.words.people.flatMap(({ word, forms = {} }) => [word, ...Object.keys(forms)]).filter((word) => !said.has(word));
  assert.deepEqual(unsaid, []);
  assert.ok(en.words.people.length >= 25, 'a notch asks for twenty of them');
});

const flat = (v, path = '') => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => flat(x, path ? `${path}.${k}` : k)) : [[path, v]]);
test('English phrases are whole, and have the right quotes', () => {
  for (const [path, text] of flat(en)) {
    if (typeof text !== 'string') continue;
    assert.ok(text && text === text.trim(), path);
    assert.doesNotMatch(text, /  |undefined|NaN|[„”]\w|'|"/, `${path}: ${text}`);
  }
  const { table, hans, games: { cruce }, review, chibit } = en;
  const said = [
    table.asksRank('Hans', 'as'), table.asksRank('Hans', '10'), table.takes('You'), table.takes('Hans'), table.pack(1), table.pack(5),
    ...[true, false].flatMap((me) => [table.shuffles('Hans', me), table.cuts('Hans', me), table.dealing('Hans', me), cruce.table.said(2, me), cruce.table.snow('Hans', me, 'duba-as'), cruce.table.doubled('Hans', me, 2), cruce.table.takesAll('Hans', me)]),
    hans.rounds(1, 1, 'cruce'), hans.rounds(5, 0, 'cruce'), hans.rounds(5, 3, 'douazecisiunu'),
    hans.worst({ deal: 1, at: 2, card: 'duba-as', instead: 'duba-9' }, false), hans.worst({ deal: 0, at: 0, card: null, instead: 'duba-9' }, true),
    review.why(1), review.why(1.5), review.at(1), review.at(3), chibit.would('cruce', { type: 'bid', value: 2 }, {}), chibit.would('cruce', { type: 'card', card: 'rosu-4' }, {}),
  ];
  for (const text of said) assert.ok(text && !/undefined|NaN|  /.test(text), text);
  assert.equal(hans.rounds(1, 1, 'cruce'), 'Of one round, one without a mistake.');
  assert.equal(table.asksRank('Hans', 'as'), 'Hans led an ace');
});

test('leaves, hearts and bells are only the suits, where cards are spoken of', () => {
  for (const part of PARTS) for (const [path, value] of flat(en[part], part)) {
    const text = typeof value === 'function' ? '' : String(value);
    for (const [found] of text.matchAll(/\S+ \S+ (?:leaves|hearts|bells|unter|ober)\b/g)) assert.doesNotMatch(found, /\b(he|she|it|who|nobody|that|this|card) leaves$/i, path);
  }
});

test('French suits have English names too', () => {
  assert.equal(inFrench('Hans led an ober', 'popă', 'en'), 'Hans led a queen');
  assert.equal(inFrench('the unter of acorns. King of leaves, Ober of bells', 'popă', 'en'), 'the jack of clubs. King of spades, Queen of diamonds');
  assert.match(inFrench(en.games.cruce.help[1].text, 'popă', 'en'), /The king is K, the queen is Q and the jack is J\./);
});
