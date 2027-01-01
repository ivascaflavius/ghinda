// How much like at home people talk: plain, a little, or altogether.
import test from 'node:test';
import assert from 'node:assert/strict';
import { NATIVE, NOW_AND_THEN, TONGUES } from '../js/text/native.js';
import { PLAIN, PLAIN_WITH } from '../js/text/plain.js';
import { understood } from '../js/raboj.js';
import { shortName } from '../js/speech.js';
import { spoken, toThem } from '../js/tongue.js';
import { T, TEXTS, language } from '../js/text.js';

const IDS = Object.keys(TEXTS.ro.people);
const EXTRA = ['casca', 'bezna'];
const linesOf = (code, id) => ({ ...TEXTS[code].people[id].lines, casca: [TEXTS[code].table.yawns[id]], bezna: [TEXTS[code].table.blownOut[id]], ...(id === 'ileana' ? { semn: [TEXTS[code].table.marked] } : {}) });
const each = (code, act) => { for (const id of IDS) for (const [moment, lines] of Object.entries(linesOf(code, id))) lines.forEach((line, i) => act(id, moment, i, line)); };
const bare = (line) => line.replace(/^Hát(\.\.\.|,) (.)/, (all, dots, first) => first.toUpperCase());
const plain = (code, id, moment, i, line) => PLAIN[code][id]?.[`${moment}.${i}`] ?? bare(line);

test('every line of Áron and Hans has one in their language, short enough for a bubble', () => {
  for (const id of Object.keys(TONGUES)) {
    assert.deepEqual(Object.keys(NATIVE[id]), [...Object.keys(TEXTS.ro.people[id].lines), ...EXTRA]);
    for (const [moment, lines] of Object.entries(NATIVE[id])) {
      assert.equal(lines.length, linesOf('ro', id)[moment].length, `${id} ${moment}`);
      assert.equal(new Set(lines).size, lines.length, `${id} ${moment}`);
      for (const line of lines) assert.ok(line.length <= 52 && line === line.trim(), line);
    }
  }
});

test('Romanian and English go line for line, or the meaning would be of another one', () => {
  each('ro', (id, moment, i) => assert.ok(linesOf('en', id)[moment][i], `${id} ${moment}.${i}`));
});

test('plain lines have nothing of the place left in them, and all belong somewhere', () => {
  const words = Object.fromEntries(['ro', 'en'].map((code) => [code, new Set(TEXTS[code].words.people.flatMap(({ word, forms = {} }) => [word.replace(/^a /, ''), ...Object.keys(forms)]))]));
  const DIALECT = { ro: /(^|[^a-zăâîșț])(no|io|da'|las'|na|îs|o fost|s-o (dus|mișcat|încălzit|stins)|sec|să (joacă|trag|bate|pune|dzâce|face|răcește)|mulțam|frace|fain|ho că|zât, mâță|tromf|iară|nime|Dumnezo|hát)(?![a-zăâîșț])|'/i, en: /(^|[^a-zăâî])(amu|frace|măi|mă|hát)(?![a-zăâî])|'/i };
  // Words that are everybody's too.
  const ALSO = { ro: [], en: [] };
  for (const code of ['ro', 'en']) {
    const known = new Set();
    each(code, (id, moment, i, line) => {
      known.add(`${id} ${moment}.${i}`);
      const text = plain(code, id, moment, i, line);
      const left = (text.toLowerCase().match(/[a-záéüăâîșț]+/g) ?? []).filter((word) => words[code].has(word) && !ALSO[code].includes(word));
      assert.deepEqual(left, [], `${code} ${id} ${moment}.${i}: ${text}`);
      assert.doesNotMatch(text, DIALECT[code], `${code} ${id} ${moment}.${i}: ${text}`);
      assert.ok(text.length <= 58 && text === text.trim(), text);
      if (code === 'ro') assert.doesNotMatch(text, /[şţ]/);
    });
    for (const [id, all] of Object.entries(PLAIN[code])) for (const key of Object.keys(all)) assert.ok(known.has(`${id} ${key}`), `${code} ${id} ${key} is nowhere`);
    for (const id of IDS) for (const [moment, lines] of Object.entries(TEXTS[code].people[id].lines)) assert.equal(new Set(lines.map((line, i) => plain(code, id, moment, i, line))).size, lines.length, `${code} ${id} ${moment}: two are the same`);
  }
});

test('what is put together with a card or a number is plain as well', () => {
  for (const code of ['ro', 'en']) for (const [what, all] of Object.entries(PLAIN_WITH[code])) for (const [id, lines] of Object.entries(all)) {
    for (const line of typeof lines === 'function' ? [lines] : Object.values(lines)) {
      const text = line(what === 'mate' ? TEXTS[code].theCard('ghinda-as') : 'x');
      assert.ok(text.length <= 90 && !/undefined|amu|frace|dzâ/i.test(text), `${id}: ${text}`);
    }
  }
});

test('a little: a word of Áron or Hans in at most a line in four, explained in both languages', () => {
  for (const id of Object.keys(TONGUES)) {
    const some = Object.entries(NOW_AND_THEN[id]).flatMap(([moment, at]) => Object.entries(at).map(([i, word]) => [moment, i, [word].flat()[0], Array.isArray(word)]));
    assert.ok(some.length <= Object.values(NATIVE[id]).flat().length / 4);
    for (const [moment, i, word, alone] of some) for (const code of ['ro', 'en']) {
      assert.ok(TEXTS[code].native.words[word], word);
      const line = TEXTS[code].people[id].lines[moment][i];
      assert.ok(alone || `${word} ${line}`.length <= 58, `${word} ${line}`);
    }
    const [moment, i, word] = some[0];
    assert.match(spoken(id, T.people[id].lines[moment][i], 'vorba').means, / = /, word);
  }
});

test('the four ways of saying a line', () => {
  assert.equal(language, 'ro');
  const { florea, hans } = T.people;
  assert.deepEqual(spoken('florea', florea.lines.licitez[0], 'deloc'), { text: 'Zic și eu ceva, că nu pot să tac.' });
  assert.deepEqual(spoken('florea', florea.lines.licitez[0], 'vorba'), { text: florea.lines.licitez[0] });
  assert.match(spoken('florea', florea.lines.licitez[0], 'toata').means, /zâc = zic/);
  assert.deepEqual(spoken('hans', hans.lines.ia[3], 'toata'), { text: 'Ordnung.', means: 'Ordine.', lang: 'de' });
  assert.deepEqual(spoken('hans', hans.lines.ia[3], 'singur'), { text: 'Ordnung.', hidden: 'Ordine.', lang: 'de' });
  assert.match(spoken('florea', florea.lines.licitez[0], 'singur').hidden, /zâc = zic/);
  assert.deepEqual(spoken('hans', 'Altceva.', 'singur'), { text: 'Altceva.' });
  assert.deepEqual(spoken('hans', 'Altceva.', 'toata'), { text: 'Altceva.' });
  assert.equal(spoken('hans', null, 'toata').text, null);
});

test('the notch for understanding them', () => {
  const all = { won: true, alone: true, chatter: 'molcom', foreign: true };
  assert.ok(understood(all));
  for (const no of [{ won: false }, { alone: false }, { alone: undefined }, { chatter: 'tace' }, { foreign: false }]) assert.ok(!understood({ ...all, ...no }), JSON.stringify(no));
});

test('everybody has a name for each of the others, and it fits in a bubble', () => {
  for (const code of ['ro', 'en']) {
    const { calls, start, luat } = TEXTS[code].address;
    for (const id of IDS) {
      assert.deepEqual(Object.keys(calls[id]).sort(), IDS.filter((other) => other !== id).sort(), `${code} ${id}`);
      for (const say of [start, luat]) for (const who of Object.values(calls[id])) assert.ok(say[id](who).length <= 58 && say[id](who).includes(who), say[id](who));
    }
  }
  assert.equal(toThem('ileana', 'start', 'aron'), 'Noroc bun, Áron bácsi! Scorul îl țin eu.');
  assert.equal(toThem('vasile', 'luat', 'hans'), "Apăi, domnu' dascăl, faină mână.");
  assert.equal(toThem('hans', 'start', null), null);
});
test('short names leave the title out, wherever it stands', () => {
  assert.deepEqual(IDS.map((id) => shortName(TEXTS.ro.people[id].name)).sort(), ['Florea', 'Hans', 'Ileana', 'Pătru', 'Vasile', 'Áron']);
});
