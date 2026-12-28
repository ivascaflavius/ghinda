import test from 'node:test';
import { KINDS } from '../../js/kinds.js';
import { better } from './strength.js';

test('66: the hard level wins more often', () => better(KINDS.saizecisase, { options: () => ({ target: 7 }), games: 60, least: 0.55 }));
