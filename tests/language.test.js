// What the texts have to keep to. Another language gets compared here with ro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTS } from '../js/text.js';
import { rareWords, createSpeech } from '../js/speech.js';
import { IDS } from '../js/ai/characters.js';

const flat = (v, path = '') => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => flat(x, path ? `${path}.${k}` : k)) : [[path, v]]);
const { ro } = TEXTS;

test('no phrase is empty, untrimmed, or written with a cedilla', () => {
  for (const [path, value] of flat(ro)) {
    if (path === 'card') continue; // takes ids, tested below
    const all = typeof value === 'function' ? (path === 'table.follow' ? ['rosu'] : [0, 1, 2, 19, 20, 101]).map((n) => value(n, path === 'table.call' ? 'rosu' : n, 'Mediu')) : [value];
    for (const text of all) {
      assert.ok(text && text === text.trim(), path);
      assert.doesNotMatch(text, /[şţŞŢ]|  |undefined|NaN/, `${path}: ${text}`);
    }
  }
});

test('numbers read naturally', () => {
  assert.equal(ro.cardsLeft(1), 'o carte');
  assert.equal(ro.cardsLeft(6), '6 cărți');
  assert.equal(ro.cardsLeft(20), '20 de cărți');
  assert.equal(ro.card('ghinda', 'as'), 'As de ghindă');
});

test('everybody has at least four lines for every moment, all short enough for a bubble', () => {
  const moments = Object.keys(ro.people.florea.lines);
  for (const id of IDS) {
    assert.deepEqual(Object.keys(ro.people[id].lines), moments);
    for (const [moment, lines] of Object.entries(ro.people[id].lines)) {
      assert.ok(new Set(lines).size >= 4, `${id} ${moment}`);
      for (const line of lines) assert.ok(line.length <= 52, `${id}: ${line} (${line.length})`);
    }
  }
});

test('a line only comes back after all the others', () => {
  const talk = createSpeech();
  const said = [1, 2, 3, 4].map(() => talk('florea', 'start', 'molcom'));
  assert.equal(new Set(said).size, 4);
  assert.equal(talk('florea', 'start', 'tace'), null);
});

test('rare words are explained', () => {
  assert.deepEqual(rareWords('No, bugăt pe amu!'), [['bugăt', 'destul'], ['amu', 'acum']]);
});
