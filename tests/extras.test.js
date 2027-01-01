// The game of the day, the holidays and the tally stick.
import test from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { GAMES, NO_DAYS, dayBefore, finishDay, gameOf, isDay, streakOn } from '../js/daily.js';
import { FEASTS, SEASONS, bowlOf, easters, feastOf, seasonOf } from '../js/holidays.js';
import { lightOf, sunOf } from '../js/light.js';
import { whoGoesBy } from '../js/ui/outside.js';
import { T } from '../js/text.js';
import { NOTCHES, carve, cut, earnedBy, earnedNow, has, keptWord, spotless, wonAt, toasted, readAbout } from '../js/raboj.js';
import { IDS } from '../js/ai/characters.js';
import { KINDS } from '../js/kinds.js';
import { retell } from '../js/review.js';
import { falseAces, onlyTruth } from '../js/games/minti.js';
import { createRandom } from '../js/random.js';
import { pointsOf } from '../js/deck.js';
import { saveSettings, showsPoints } from '../js/settings.js';

test('a day always has the same game and people, and all the games come round', () => {
  assert.deepEqual(gameOf('2026-12-26'), gameOf('2026-12-26'));
  const seen = new Set();
  let day = '2027-03-01';
  for (let i = 0; i < 40; i++, day = dayBefore(day)) {
    const { game, guest, others } = gameOf(day);
    seen.add(game);
    assert.ok(KINDS[game] && !KINDS[game].live);
    assert.deepEqual([guest, ...others].sort(), [...IDS].sort());
  }
  assert.deepEqual(seen, new Set(GAMES));
});
test('only real days are taken from a link', () => {
  assert.ok(isDay('2026-12-26'));
  ['2026-02-30', '2026-13-01', 'x', '', '<b>', '26-12-2026'].forEach((text) => assert.ok(!isDay(text), text));
});
test('days in a row: one after another, once each, never from an old link', () => {
  let days = finishDay(NO_DAYS, '2026-12-25', '2026-12-25');
  days = finishDay(days, '2026-12-26', '2026-12-26');
  assert.equal(days.streak, 2);
  assert.equal(finishDay(days, '2026-12-26', '2026-12-26').streak, 2);
  assert.equal(finishDay(days, '2026-12-20', '2026-12-26').streak, 2);
  assert.equal(streakOn(days, '2026-12-27'), 2);
  assert.equal(streakOn(days, '2026-12-28'), 0);
});
test('Easter, as each church keeps it', () => {
  const dates = (y) => easters(y).map((t) => new Date(t).toISOString().slice(5, 10));
  assert.deepEqual(dates(2024), ['05-05', '03-31']);
  assert.deepEqual(dates(2025), ['04-20', '04-20']);
  assert.deepEqual(dates(2026), ['04-12', '04-05']);
  assert.deepEqual(dates(2027), ['05-02', '03-28']);
  const on = (...d) => seasonOf(new Date(...d));
  assert.ok(on(2026, 11, 26).carols && on(2026, 11, 26).snow && !on(2026, 11, 26).eggs);
  assert.ok(on(2027, 4, 2).eggs && !on(2027, 6, 1).snow);
});
test('what earns a notch, and what just misses', () => {
  const best = { streak: 1 };
  const base = { level: 'mediu', won: true, best, games: ['cruce'] };
  assert.deepEqual(earnedBy({ ...base, state: { game: 'septic', score: [3, 1] } }), ['prima']);
  assert.ok(earnedBy({ ...base, level: 'greu', state: { game: 'cruce', score: [11, -1] } }).includes('zero'));
  assert.ok(!earnedBy({ ...base, won: false, level: 'greu', state: { game: 'cruce', score: [-1, 11] } }).length);
  const kept = { game: 'cruce', bidder: 0, bid: 4, calls: [{ seat: 0, points: 40 }], summary: { kept: true } };
  assert.deepEqual(earnedNow(kept), ['licitatie', 'patruzeci']);
  assert.deepEqual(earnedNow({ ...kept, bidder: 2, calls: [{ seat: 2, points: 40 }] }), []);
  const log = [{ seat: 0, rank: 'as', by: null }, { seat: 1, rank: 'as', by: null }, { seat: 0, rank: 'as', by: null }, { seat: 0, rank: 'as', by: 2 }];
  assert.equal(falseAces({ log, drawn: [['rosu-9', 'duba-as', 'duba-2']] }), 1);
});
test('what was added with the forty', () => {
  const base = { level: 'mediu', won: true, best: {}, games: ['cruce'] };
  const cruce = (score, points, more) => earnedBy({ ...base, state: { game: 'cruce', score }, points, ...more });
  assert.ok(cruce([11, 7], [[0, 0], [1, 7], [11, 7]]).includes('intoarcere'));
  assert.ok(!cruce([11, 7], [[0, 0], [2, 7], [11, 7]]).includes('intoarcere'));
  assert.ok(!cruce([4, 11], [[0, 0], [1, 7], [4, 11]], { won: false }).includes('intoarcere'));
  assert.ok(cruce([11, 10], []).includes('mustata') && !cruce([11, 9], []).includes('mustata'));
  assert.ok(!earnedBy({ ...base, state: { game: 'popa', score: [1, 0], loser: 1 } }).includes('mustata'));
  assert.ok(cruce([11, 4], [], { hour: 2 }).includes('noapte') && !cruce([11, 4], [], { hour: 23 }).includes('noapte'));
  const log = [{ seat: 0, rank: '9' }, { seat: 1, rank: 'as' }, { seat: 0, rank: 'as' }];
  assert.ok(onlyTruth({ log, drawn: [['rosu-9', 'duba-as'], ['duba-7']] }));
  assert.ok(!onlyTruth({ log, drawn: [['rosu-9', 'duba-8'], ['duba-7']] }));
  assert.ok(!onlyTruth({ log: [log[1]], drawn: [[], ['duba-7']] }));
  const kept = new Map();
  globalThis.localStorage = { getItem: (name) => kept.get(name) ?? null, setItem: (name, value) => kept.set(name, value), removeItem: (name) => kept.delete(name) };
  [1, 1, 1, 1, 0, 1, 1, 1, 1].forEach((yes) => assert.deepEqual(keptWord(yes), []));
  assert.deepEqual(keptWord(true), ['cuvant']);
  ['florea', 'vasile', 'patru', 'ileana', 'hans', 'hans'].forEach((id) => assert.deepEqual(wonAt(id), []));
  assert.deepEqual(wonAt('aron'), ['gazde']);
  delete globalThis.localStorage;
});
test('the notches from the games themselves', () => {
  const over = { phase: 'summary', summary: { change: [1, 0] } };
  const trick = (winner) => ({ winner, cards: [] });
  assert.deepEqual(earnedNow({ ...over, game: 'cruce', hands: [[], [], [], []], calls: [], tricks: [trick(0), trick(2)] }), ['maini']);
  assert.deepEqual(earnedNow({ ...over, game: 'cruce', hands: [[], [], []], calls: [], tricks: [trick(0), trick(2)] }), []);
  assert.deepEqual(earnedNow({ ...over, game: 'septic', points: [8, 0] }), ['opt']);
  assert.deepEqual(earnedNow({ ...over, game: 'saizecisase', calls: [], closed: { seat: 0 } }), ['inchis']);
  assert.deepEqual(earnedNow({ ...over, game: 'saizecisase', calls: [], closed: { seat: 1 } }), []);
  assert.deepEqual(earnedNow({ game: 'american', owed: 6, pile: [{ seat: 1, card: 'rosu-2' }, { seat: 0, card: 'duba-2' }] }), ['sase']);
  assert.deepEqual(earnedNow({ game: 'american', owed: 6, pile: [{ seat: 0, card: 'rosu-2' }, { seat: 1, card: 'duba-2' }] }), []);
  assert.deepEqual(earnedNow({ ...over, game: 'douazecisiunu', hands: [['rosu-9', 'rosu-3', 'duba-7', 'duba-2']] }), ['douazeci']);
  const lie = { by: 0, lied: true };
  assert.deepEqual(earnedNow({ ...over, game: 'minti', log: [lie, lie, lie, { by: 0, lied: false }] }), []);
  assert.deepEqual(earnedNow({ ...over, game: 'minti', log: [lie, lie, lie, lie] }), ['prinsi']);
  assert.ok(spotless([{ loss: 0 }, { loss: 0 }, { loss: 0 }]) && !spotless([{ loss: 0 }, { loss: 0 }]) && !spotless([{ loss: 0 }, { loss: 1 }, { loss: 0 }]));
});

test('whoever had the notch for the tune on the plates has the one for the jug', () => {
  const kept = new Map([['ghinda.raboj.v1', JSON.stringify({ done: { prima: 1, blide: 1 }, food: ['florea', 'hans'] })]]);
  const before = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); } };
  assert.ok(has('cana') && !NOTCHES.includes('blide'));
  assert.equal(cut(), 2);
  assert.deepEqual(carve('cana', 'zi'), ['zi']);
  assert.deepEqual(toasted(['florea', 'vasile', 'patru']), []);
  assert.deepEqual(toasted(['ileana', 'aron']), ['oaspeti']);
  assert.equal(cut(), 4);
  for (const id of ['florea', 'vasile', 'patru', 'ileana', 'hans', 'hans']) assert.deepEqual(readAbout(id), []);
  assert.deepEqual(readAbout('aron'), ['tinuturi']);
  globalThis.localStorage = before;
});

test('the feasts of the village come on their days', () => {
  const on = (text) => feastOf(new Date(`${text}T12:00`));
  const days = { '2027-03-01': 'martisor', '2027-04-23': 'sangeorz', '2027-06-24': 'sanziene', '2027-07-15': 'cununa', '2026-11-30': 'andrei', '2026-12-06': 'nicolae', '2026-12-18': 'ignat', '2026-12-26': 'craciun', '2027-01-07': 'craciun', '2027-01-08': null, '2027-02-05': 'farsang', '2027-03-28': 'pasti', '2027-05-02': 'pasti', '2027-06-20': 'rusalii', '2027-08-10': null };
  for (const [day, feast] of Object.entries(days)) assert.equal(on(day), feast, day);
  assert.deepEqual(Object.keys(T.calendar.feasts), Object.keys(FEASTS));
});

test('what goes by the window suits the season', () => {
  for (const id of IDS) for (let m = 0; m < 12; m++) {
    const who = whoGoesBy(id, new Date(2027, m, 12));
    assert.ok(who.length, `${id} ${m}`);
    if (m < 2 || m === 11) assert.ok(!who.some((w) => ['urs', 'barza', 'gaina', 'gaste', 'bou'].includes(w)));
    else assert.ok(!who.includes('sanie'));
  }
  assert.deepEqual(whoGoesBy('vasile', new Date(2027, 5, 20)), ['bou']);
});

test('a round told again adds up to what was on the board', () => {
  for (const id of ['cruce', 'septic', 'saizecisase']) {
    const { Rules } = KINDS[id];
    for (let seed = 0; seed < 60; seed++) {
      const random = createRandom(seed);
      const players = (Rules.OPTIONS.players ?? [2])[seed % (Rules.OPTIONS.players?.length ?? 1)];
      let state = Rules.create({ players, callOn: seed % 2 ? 'any' : 'lead' }, seed);
      while (state.phase !== 'summary') { const moves = Rules.legalMoves(state, state.turn); state = Rules.apply(state, moves[Math.floor(random() * moves.length)]); }
      const told = retell(state, { ...Rules, worth: Rules.worth ?? pointsOf }, players);
      assert.ok(told.length - state.tricks.length <= (id === 'saizecisase' ? 1 : 0));
      assert.deepEqual(told.at(-1).points, state.points, `${id} ${seed}`);
    }
  }
});

test('the points of the round are hidden on the hardest level, unless asked for', () => {
  assert.equal(showsPoints('mediu'), true);
  assert.equal(showsPoints('greu'), false);
  saveSettings({ points: true });
  assert.equal(showsPoints('greu'), true);
  saveSettings({ points: null });
});

test('Cruce: the rest is laid down at once only when nobody can take any of it', () => {
  const { Rules } = KINDS.cruce;
  let offered = 0;
  for (let seed = 0; seed < 900; seed++) {
    const random = createRandom(seed);
    const players = Rules.OPTIONS.players[seed % 3];
    let state = Rules.create({ players, mustBeat: seed % 2 === 0, callOn: seed % 5 ? 'lead' : 'any' }, seed);
    while (state.phase !== 'summary') {
      const moves = Rules.legalMoves(state, state.turn);
      const rest = moves.find((m) => m.type === 'rest');
      if (rest) {
        offered++;
        const { turn } = state;
        assert.deepEqual(Rules.takesAll(Rules.view(state, turn), state.hands[turn]), Rules.takesAll(state, state.hands[turn]));
        const after = Rules.apply(state, rest);
        assert.equal(after.phase, 'summary');
        assert.ok(after.tricks.slice(state.tricks.length).every(({ winner }) => winner === turn), `${seed}`);
        assert.equal(after.points.reduce((a, b) => a + b), 120 + after.calls.reduce((sum, c) => sum + c.points, 0));
        // Whatever the others would have done instead.
        for (let k = 0; k < 6; k++) {
          let other = state;
          for (const card of Rules.takesAll(state, state.hands[turn])) {
            other = Rules.apply(other, { type: 'card', card });
            while (other.phase === 'play' && other.trick.length) { const can = Rules.legalMoves(other, other.turn); other = Rules.apply(other, can[Math.floor(random() * can.length)]); }
            assert.equal(other.tricks.at(-1).winner, turn, `${seed}`);
          }
        }
      }
      const cards = moves.filter((m) => m.type !== 'rest');
      state = Rules.apply(state, cards[Math.floor(random() * cards.length)]);
    }
  }
  assert.ok(offered > 20, String(offered));
});

test('the light follows the hour, and the sun the time of the year', () => {
  const at = (month, hour) => lightOf(new Date(2026, month - 1, 15, hour));
  assert.deepEqual([3, 9, 13, 16, 20].map((hour) => at(12, hour)), ['noapte', 'dimineata', 'zi', 'amurg', 'noapte']);
  assert.deepEqual([3, 7, 16, 20, 23].map((hour) => at(6, hour)), ['noapte', 'dimineata', 'zi', 'amurg', 'noapte']);
  // About when it is in Timișoara: just before eight to half past four, and half past five to half past nine.
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.6, `${a} and ${b}`);
  const [winter, summer] = [sunOf(new Date(2026, 11, 21)), sunOf(new Date(2026, 5, 21))];
  near(winter.rise, 7.9); near(winter.set, 16.4); near(summer.rise, 5.5); near(summer.set, 21.5);
});

test('the bowl on the chest holds what the season has', () => {
  // Easter is on 12 April in 2026, and on the 5th for the others.
  assert.deepEqual([[2026, 0, 10], [2026, 2, 20], [2026, 3, 4], [2026, 4, 9], [2026, 6, 1], [2026, 9, 1], [2026, 11, 27]].map((d) => bowlOf(new Date(...d))), ['iarna', 'iarna', 'primavara', 'primavara', 'vara', 'toamna', 'iarna']);
  for (const name of [...SEASONS.flatMap((one) => [one, `${one}-1`]), 'gol']) assert.ok(existsSync(new URL(`../images/blid/${name}.webp`, import.meta.url)), name);
});

test('a lamp that was lit in 1.30 is still lit', async () => {
  const kept = new Map([['ghinda.settings.v1', JSON.stringify({ v: 3, lamp: true })]]);
  const before = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); }, removeItem: () => {} };
  const { getSettings } = await import('../js/settings.js?lamp');
  assert.equal(getSettings().light, 'aprinsa');
  assert.ok(!('lamp' in getSettings()));
  globalThis.localStorage = before;
});
