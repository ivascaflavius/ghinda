import test from 'node:test';
import assert from 'node:assert/strict';
import { nearest } from '../js/keys.js';

const box = (x, y, w = 40, h = 40) => ({ left: x, right: x + w, top: y, bottom: y + h });

test('an arrow goes to the nearest thing that way, and nowhere if there is none', () => {
  const boxes = [box(100, 0), box(200, 0), box(0, 100), box(100, 110)];
  const from = box(0, 0);
  assert.equal(nearest(from, boxes, [1, 0]), 0);
  assert.equal(nearest(from, boxes, [0, 1]), 2);
  assert.equal(nearest(from, boxes, [-1, 0]), -1);
  assert.equal(nearest(box(100, 110), [from, ...boxes.slice(0, 3)], [0, -1]), 1);
});

test('something far to the side is not ahead', () => {
  assert.equal(nearest(box(0, 0), [box(20, 300)], [1, 0]), -1);
});
