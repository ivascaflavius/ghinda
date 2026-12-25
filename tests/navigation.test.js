import test from 'node:test';
import assert from 'node:assert/strict';
import { backAction } from '../js/navigation.js';

test('Back takes one step, and only leaves from the cover', () => {
  const back = (screen, dialog = null) => backAction({ screen, dialog });
  assert.equal(back('cover'), 'exit');
  assert.equal(back('cover', 'settings'), 'close-dialog');
  assert.equal(back('setup'), 'home');
  assert.equal(back('end'), 'home');
  assert.equal(back('play'), 'pause');
  assert.equal(back('play', 'pause'), 'resume');
  assert.equal(back('play', 'hint'), 'close-dialog');
  assert.equal(back('play', 'round'), 'pause');
});
