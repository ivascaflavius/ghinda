import test from 'node:test';
import assert from 'node:assert/strict';
import { differing, houseAt, rulesAt } from '../js/hosts.js';
import * as Rules from '../js/games/cruce.js';

const kind = { id: 'cruce', Rules, house: ['bidAfter', 'maxBid', 'mustBeat', 'callOn', 'leadByTwo'] };

test('the rules that differ are found, whichever side leaves something unsaid', () => {
  assert.deepEqual(differing(kind, Rules.DEFAULTS, {}), []);
  assert.deepEqual(differing(kind, { ...Rules.DEFAULTS, ...rulesAt('vasile', 'cruce') }, {}), ['mustBeat']);
  for (const id of ['florea', 'vasile', 'patru', 'ileana', 'hans', 'aron']) assert.ok(!('callOn' in rulesAt(id, 'cruce')), `${id} lets twenty be called halfway through a trick`);
  // Somebody who plays like that at home isn't told about it.
  assert.deepEqual(differing(kind, houseAt('vasile', kind), rulesAt('vasile', 'cruce')), []);
  assert.deepEqual(differing(kind, Rules.DEFAULTS, { mustBeat: false }), ['mustBeat']);
});
