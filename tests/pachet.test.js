// The pack by itself, outside any game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/text.js';
import { rankOf } from '../js/deck.js';
import { createRandom } from '../js/random.js';
import { IDS } from '../js/ai/characters.js';
import { IN_ORDER, SCENES, cutAt, shuffled, usesOf } from '../js/pachet.js';

const here = (path) => existsSync(new URL(`../${path}`, import.meta.url));

test('no card is lost or doubled, however the pack is shuffled and cut', () => {
  const random = createRandom(7);
  let order = [...IN_ORDER];
  assert.equal(new Set(order).size, 33);
  for (let i = 0; i < 50; i++) { order = i % 2 ? shuffled(order, random) : cutAt(order, i); assert.deepEqual([...order].sort(), [...IN_ORDER].sort()); }
  assert.deepEqual(cutAt([1, 2, 3, 4], 3), [4, 1, 2, 3]);
});

test('every card says what it is worth and who is on it, and has its large picture', () => {
  for (const card of IN_ORDER) {
    assert.ok(here(`images/mari/${card}.webp`), card);
    if (['as', '3', '2'].includes(rankOf(card)) || card === 'popa') assert.equal(T.pack.who[card].length, 2, card);
    const uses = usesOf(card);
    if (card === 'popa') { assert.equal(uses, null); continue; }
    for (const text of [T.pack.points(uses.points), T.pack.points(uses.twentyOne), T.pack.claims(uses.claim), T.pack.inPopa[uses.popa]]) assert.ok(text && !/undefined|NaN/.test(text), `${card}: ${text}`);
  }
  assert.deepEqual(usesOf('verde-as'), { points: 11, septic: 1, twentyOne: 11, claim: 6, popa: true });
  assert.deepEqual(usesOf('duba-7'), { points: null, septic: 0, twentyOne: 7, claim: 1, popa: false });
  for (const id of IDS) assert.ok(here(`images/mari/verso-${id}.webp`), id);
  for (const id of SCENES) { assert.equal(T.pack.story[id].length, 2); assert.ok(here(`images/pachet/${id}.webp`), id); }
});
