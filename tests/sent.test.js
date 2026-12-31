// A game sent to somebody else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../js/kinds.js';
import { DEALT_AGAIN, decode, encode } from '../js/sent.js';

const others = ['florea', 'hans', 'aron'];
test('a game comes out of its letters as it went in', () => {
  for (const [id, { Rules, seats }] of Object.entries(KINDS)) {
    for (const pick of [0, 1]) {
      const options = Object.fromEntries(Object.entries(Rules.OPTIONS).map(([name, values]) => [name, values[pick] ?? values[0]]));
      const game = { id, level: 'greu', seed: 4294967295, people: [null, ...others.slice(0, seats(options) - 1)], options, cuts: [0, 12, DEALT_AGAIN, 31] };
      const code = encode(game);
      assert.match(code, /^[\w.]+$/, 'fits in an address as it is');
      assert.deepEqual(decode(code), game);
    }
  }
});

test('anything else is refused', () => {
  const good = encode({ id: 'cruce', level: 'mediu', seed: 7, people: [null, ...others], options: KINDS.cruce.Rules.DEFAULTS });
  assert.ok(decode(good));
  for (const bad of ['', 'cruce', `${good}.x`, good.replace('cruce', 'toString'), good.replace('.1.', '.7.'), good.replace('.045.', '.044.'), good.replace('.045.', '.04.'), good.replace('0000', '9000'), `${good}<`]) assert.equal(decode(bad), null, bad);
});

test('a link from before a rule was added still opens, with how it was played then', () => {
  const { OPTIONS } = KINDS.cruce.Rules;
  const now = encode({ id: 'cruce', level: 'mediu', seed: 7, people: [null, ...others], options: KINDS.cruce.Rules.DEFAULTS });
  const parts = now.split('.');
  assert.deepEqual(decode(now).options, KINDS.cruce.Rules.DEFAULTS);
  OPTIONS.fresh = [false, true];
  try { assert.deepEqual(decode(now).options, { ...KINDS.cruce.Rules.DEFAULTS, fresh: false }); } finally { delete OPTIONS.fresh; }
  parts[4] += '0';
  assert.equal(decode(parts.join('.')), null, 'more rules than there are');
});
