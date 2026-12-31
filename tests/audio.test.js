import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { IDS } from '../js/ai/characters.js';
import { AROUND, EFFECTS, TUNES, heardAround, levels, partsOf, programOf } from '../js/audio.js';

const files = [...Object.entries(EFFECTS).flatMap(([name, n]) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`)), ...Object.keys(TUNES).flatMap((place) => [...partsOf(place, false), ...partsOf(place, true)]), ...Object.keys(AROUND).filter((name) => !EFFECTS[name]), 'acordaj', 'iarmaroc', 'soba', 'ceas'];

test('every sound has its file, and no file is left over', () => {
  files.forEach((f) => assert.ok(existsSync(`sounds/${f}.mp3`), f));
  assert.equal(readdirSync('sounds').length, files.length);
  assert.ok(files.reduce((sum, f) => sum + statSync(`sounds/${f}.mp3`).size, 0) < 9.2e6);
});
test('whatever the game asks for exists', () => {
  const code = ['js/play.js', 'js/main.js', 'js/ui/room.js', 'js/ui/props.js', ...readdirSync('js/kinds').map((f) => `js/kinds/${f}`)].map((f) => readFileSync(f, 'utf8')).join('\n');

  for (const line of code.split('\n').filter((l) => /playSound\(|sound: /.test(l))) {
    for (const [, name] of line.matchAll(/(?:playSound\(|sound: )'([a-z]+)'/g)) assert.ok(EFFECTS[name], name);
  }

});
test('when it is tense the music steps back and the clock is heard', () => {
  const [calm, tense] = [levels(false), levels(true)];
  assert.ok(tense.tune < calm.tune / 3 && tense.ceas > 0.4 && !calm.ceas);
});

test('everybody has music of their own', () => {
  IDS.forEach((id) => assert.ok(TUNES[id], id));
  assert.equal(new Set(Object.values(TUNES)).size, IDS.length + 1);
});

test('the tunes take turns, at a table and at the fair', () => {
  assert.deepEqual(programOf({ guest: 'hans', people: ['florea', 'hans', 'aron'] }), ['hans', 'florea', 'aron']);
  assert.deepEqual(programOf({ guest: 'hans', people: ['hans'], from: 'florea' }), ['hans', 'florea']);
  assert.deepEqual(programOf({ guest: 'hans', people: ['hans'], from: 'hans' }), ['hans']);
  assert.deepEqual(programOf({ guest: 'hans', people: [null, 'hans'], from: 'other' }), ['hans']);
  const hosts = ['florea', 'vasile', 'patru', 'ileana', 'hans', 'aron'];
  assert.deepEqual(programOf({ hosts, at: 0 }), ['targ', 'florea', 'vasile']);
  assert.deepEqual(programOf({ hosts, at: 5 }), ['aron', 'targ', 'florea']);
  assert.deepEqual(programOf({ hosts, at: 6 }), ['florea', 'targ', 'vasile']);
});

test('what is heard around goes with the hour and the season', () => {
  const at = (month, hour) => heardAround(new Date(2026, month - 1, 15, hour));
  const all = new Set(heardAround(new Date(), true));
  assert.ok(at(7, 18).includes('clopot') && !at(7, 14).includes('clopot') && heardAround(new Date(2026, 6, 19, 10)).includes('clopot'));
  for (let month = 1; month <= 12; month++) for (let hour = 0; hour < 24; hour++) {
    const now = at(month, hour);
    now.forEach((name) => { assert.ok(AROUND[name] > 0, name); all.add(name); });
    assert.ok(new Set(now).size >= 4, 'enough that the same is not heard again right away');
  }
  assert.deepEqual([...all].sort(), Object.keys(AROUND).sort());
  assert.ok(at(7, 22).includes('greieri') && !at(7, 12).includes('greieri') && !at(1, 22).includes('greieri'));
  assert.ok(at(5, 10).includes('cuc') && !at(10, 10).includes('cuc'));
  assert.ok(at(1, 12).includes('zapada') && !at(7, 12).includes('zapada'));
  assert.ok(at(10, 23).includes('bufnita') && !at(10, 12).includes('bufnita'));
});
