// What the texts have to keep to. Another language gets compared here with ro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTS } from '../js/text.js';
import { createSpeech } from '../js/speech.js';
import { existsSync } from 'node:fs';
import { REGIONS } from '../js/map.js';
import { MANY, countHeard, hear, heard, rareWords, saidBy } from '../js/lexicon.js';
import { DRAWERS, KINDS } from '../js/kinds.js';
import { IDS } from '../js/ai/characters.js';
import { NOTCHES } from '../js/raboj.js';

const flat = (v, path = '') => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => flat(x, path ? `${path}.${k}` : k)) : [[path, v]]);
const { ro } = TEXTS;

test('no phrase is empty, untrimmed, or written with a cedilla', () => {
  for (const [path, value] of flat(ro)) {
    if (typeof value === 'function') continue; // called below, each with what it expects
    const all = [value];
    for (const text of all) {
      assert.ok(text && text === text.trim(), path);
      assert.doesNotMatch(text, /[şţŞŢ]|  |undefined|NaN/, `${path}: ${text}`);
    }
  }
});

test('phrases with names and numbers come out whole', () => {
  const { table, round, end } = ro;
  const { cruce, septic, saizecisase } = ro.games;
  const all = [
    table.upTo(11), table.round(0, 40), table.scoreSpoken('Noi', -3, 'Ei', 5), table.bidOf('Hans', 2), table.pack(0), table.pack(1), table.pack(20),
    table.thinking('Hans'), table.follow('rosu'), table.call(40, 'duba'), table.call(20, 'verde'), table.played('Hans', 'As de roșu'), table.takes('Hans'),
    end.won(true), end.won(false), end.lost(null), end.lost('Hans'), end.record(0, 1, 'Mediu'), ro.deal_no(5), ro.version('1.0.0'),
    cruce.table.said(2, true), cruce.table.said(2, false), cruce.table.bid('Hans', 2), cruce.table.myBid(2),
    ...[true, false].flatMap((a) => [true, false].map((b) => cruce.table.title(a, b))),
    septic.table.stopped('Hans'), ...[1, 0, -1].map(septic.table.title),
    ...[true, false].flatMap((mine) => [saizecisase.table.closed('Hans', mine), saizecisase.table.swapped('Hans', mine), saizecisase.table.title(mine),
      ...['goal', 'most', 'failed'].map((how) => saizecisase.table.how(how, 'Hans', mine))]),
  ];
  for (const text of all) assert.ok(text && !/undefined|NaN|  /.test(text), text);
  assert.ok(round);
});

test('every game has its rules named, its help and its tips', () => {
  for (const [id, kind] of Object.entries(KINDS)) {
    for (const [name, values] of Object.entries(kind.Rules.OPTIONS)) {
      assert.ok([...kind.main, ...kind.house].includes(name), `${id}.${name}`);
      for (const v of values) assert.ok(ro.games[id].rules[name].values[v], `${id}.${name}.${v}`);
    }
    assert.ok(ro.games[id].help.length > 2 && ro.games[id].about);
    for (const [name, value] of Object.entries(kind.short)) assert.ok(name in kind.Rules.OPTIONS, `${id}: ${name} ${value}`);
  }
  assert.ok(DRAWERS.every((id) => ro.games[id].name));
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

test('everybody has something to shout when they win, short enough for a small screen', () => {
  assert.deepEqual(Object.keys(ro.strigaturi.theirs).sort(), [...IDS].sort());
  for (const text of [...ro.strigaturi.mine, ...Object.values(ro.strigaturi.theirs).flat()]) for (const line of text.split('\n')) assert.ok(line.length <= 36, line);
  for (const text of ro.strigaturi.mine) assert.equal(text.split('\n').length, 2, text);
});

test('rare words are explained', () => {
  assert.deepEqual(rareWords('No, bugăt pe amu!'), [['bugăt', 'destul'], ['amu', 'acum']]);
});

test('every word of the lexicon is said by somebody, and no form belongs to two', () => {
  const { people, cards, village } = ro.words;
  for (const { word } of people) assert.ok(saidBy(word).length, `nobody says ${word}`);
  const forms = people.flatMap(({ word, forms: more = {} }) => [word, ...Object.keys(more)]);
  assert.equal(new Set(forms).size, forms.length);
  for (const { word, means } of [...people, ...cards, ...village]) assert.ok(word && means, word);
  assert.ok(people.length >= MANY);
  for (const id of IDS) {
    for (const what of ['places', 'scenes', 'speech', 'port', 'bucate', 'obiecte']) assert.ok(ro.region[what][id]?.length > 20, `${what} ${id}`);
  }
});

test('a word comes with a line it is in, also when it was kept under another entry', () => {
  const kept = new Map([['ghinda.vorbe.v1', JSON.stringify({ câne: ['florea', 'No, hai pe mâne.'], șe: ['patru', 'Șe fași, măi?'] })]]);
  const before = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); } };
  assert.deepEqual(heard(), { mâne: ['florea', 'No, hai pe mâne.'], șe: ['patru', 'Șe fași, măi?'], fași: ['patru', 'Șe fași, măi?'] });
  globalThis.localStorage = before;
});

test('a word counts once, for whoever said it first', () => {
  const kept = new Map();
  globalThis.localStorage ??= { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); }, removeItem: (k) => { kept.delete(k); } };
  const before = countHeard();
  assert.equal(hear('florea', 'No, bugăt pe amu!'), 2);
  assert.equal(hear('ileana', 'No, amu să videm!'), 1);
  assert.equal(countHeard() - before, 3);
});

test('what people remember, the notches and the days come out whole', () => {
  for (const id of IDS) {
    const { batut, pierdut, serie } = ro.people[id].tine;
    for (const text of [batut(ro.when.before), pierdut(ro.when.before), serie(12)]) assert.ok(text.length <= 62 && !/undefined|\$/.test(text), text);
  }
  assert.deepEqual(Object.keys(ro.raboj.notches), NOTCHES);
  assert.equal(ro.daily.of('2026-12-05'), 'Partida din 5 decembrie');
  assert.equal(ro.daily.with(['Hans', 'Áron', 'Ileana']), 'Cu Hans, Áron și Ileana');
});

test('every land has a name, a short text and a picture that is there, in both languages', () => {
  for (const id of IDS) {
    const [mine, theirs] = [ro, TEXTS.en].map((text) => text.region.lands[id]);
    assert.ok(mine.length >= 3 && mine.length <= 5, id);
    assert.deepEqual(mine.map((land) => land[2]), theirs.map((land) => land[2]));
    for (const [name, text, picture] of [...mine, ...theirs]) {
      assert.ok(name && text.length > 20 && text.length <= 200, `${name} (${text.length})`);
      if (picture) assert.ok(existsSync(new URL(`../images/tari/${picture}.webp`, import.meta.url)), picture);
    }
    for (const text of [ro, TEXTS.en]) assert.ok(text.region.spans[id] && (id === 'hans' ? text.region.saxons.text : text.region.others[id]), id);
  }
});

test('each of the six lands on the map is one piece', () => {
  for (const id of IDS) assert.equal(REGIONS[id].match(/M/g).length, 1, id);
});
