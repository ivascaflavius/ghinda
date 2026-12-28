import test from 'node:test';
import assert from 'node:assert/strict';
import { backAction } from '../js/navigation.js';

test('Back takes one step, and only leaves from the cover', () => {
  const back = (screen, dialog = null) => backAction({ screen, dialog });
  assert.equal(back('cover'), 'exit');
  assert.equal(back('cover', 'settings'), 'close-dialog');
  assert.equal(back('chest'), 'cover');
  assert.equal(back('origin'), 'cover');
  assert.equal(back('setup'), 'chest');
  assert.equal(back('end'), 'chest');
  assert.equal(back('map'), 'chest');
  assert.equal(back('targ'), 'map');
  assert.equal(back('sezatoare'), 'cover');
  assert.equal(back('locks'), 'setup');
  assert.equal(back('play'), 'pause');
  assert.equal(back('play', 'pause'), 'resume');
  assert.equal(back('play', 'hint'), 'close-dialog');
  assert.equal(back('play', 'round'), 'pause');
});
