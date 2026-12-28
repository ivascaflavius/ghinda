import test from 'node:test';
import { KINDS } from '../../js/kinds.js';
import { better } from './strength.js';

for (const players of [2, 3]) {
  test(`Cruce in ${players}: the hard level wins more often`, () => better(KINDS.cruce, { options: (seed) => ({ players, bidAfter: seed % 4 ? 6 : 3 }), games: 24, sides: players, least: 1.2 / players }));
}
