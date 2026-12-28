import test from 'node:test';
import { KINDS } from '../../js/kinds.js';
import { better } from './strength.js';

test('Cruce in four: the hard level wins more often', () => better(KINDS.cruce, { games: 60, least: 0.6 }));
