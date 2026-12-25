import test from 'node:test';
import assert from 'node:assert/strict';
import { beat } from '../js/audio.js';

test('the music stays gentle, in range, and never stops for long', () => {
  for (const [name, tense] of [['masa', false], ['nunta', false], ['masa', true], ['nunta', true]]) {
    let quiet = 0;
    for (let n = 0; n < 700; n++) {
      const notes = beat(n, name, tense);
      quiet = notes.length ? 0 : quiet + 1;
      assert.ok(quiet < 4, `${name} silent at ${n}`);
      assert.ok(notes.reduce((sum, { gain }) => sum + gain, 0) <= 0.5);
      for (const { freq } of notes) assert.ok(freq > 60 && freq < 1200, `${name} ${freq}`);
    }
  }
});
