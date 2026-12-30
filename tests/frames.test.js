import test from 'node:test';
import assert from 'node:assert/strict';
import { missed, paceOf } from '../js/frames.js';

const times = (n, gap) => Array(n).fill(gap);
// As the counter goes over them, fifteen at a time.
const all = (gaps) => gaps.slice(14).reduce((sum, _, i) => sum + missed(gaps.slice(i, i + 15)), 0);

test('a screen that slows down by itself has lost no frames', () => {
  assert.equal(all([...times(40, 16.7), ...times(48, 41.7), ...times(40, 8.3), ...times(40, 16.7)]), 0);
  assert.equal(paceOf(times(15, 41.7)), 24);
  assert.equal(paceOf(times(15, 16.6)), 60);
  assert.equal(paceOf(times(15, 8.4)), 120);
});

test('a frame that is late is still counted, whatever the pace', () => {
  assert.equal(all([...times(20, 16.7), 58, ...times(20, 16.7)]), 2);
  assert.equal(all([...times(20, 8.3), 25, ...times(20, 8.3)]), 2);
  assert.equal(all([...times(20, 41.7), 125, ...times(20, 41.7)]), 2);
});
