import test from 'node:test';
import { KINDS } from '../../js/kinds.js';
import { better } from './strength.js';

test('Șeptic: the hard level wins more often', () => better(KINDS.septic, { options: () => ({ target: 3 }), games: 60, least: 0.55 }));
test('Șeptic in four: the hard level wins more often', () => better(KINDS.septic, { options: () => ({ players: 4, target: 1 }), games: 60, least: 0.55 }));
