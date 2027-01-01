// flow/thinking.js
// Hans looks at a finished round. It takes him a moment. What he finds is also
// kept, for the end of the game and for "Cum joci tu".

import { save } from '../settings.js';
import * as Raboj from '../raboj.js';
import { choices as ownCards, slipOf, turningPoint } from '../hindsight.js';
import * as Habits from '../habits.js';
import { app } from '../app.js';
import { render } from '../view.js';
import { notched } from '../tell.js';
import { today } from './saved.js';

// The same round may have been played more than once.
export const roundKey = (state, real = !app.game?.trial) => `${state.seed}.${state.dealNo}${!real ? `.${state.tricks.flatMap((t) => t.cards.map((p) => p.card)).join('')}` : ''}`;
// real: it was played for good, whatever is on the table by now. False if there
// was nothing to choose.
export function think(state, real = !app.game?.lesson && !app.game?.trial) {
  const key = roundKey(state, real || !app.game?.trial);
  if (app.thought.key === key) return true;
  if (!ownCards(state).length) return false; // a game he has no eye for, or all laid down at once
  const mine = { key, found: null, done: false };
  app.thought = mine;
  turningPoint(state).then((found) => {
    Object.assign(mine, { found, done: true });
    if (real) {
      Habits.noteSlip(key, found && slipOf(found, state.game), today(), state.game);
      keep(state, found ? { at: found.at, card: found.card ?? null, instead: found.instead, loss: found.loss, whose: found.whose } : { loss: 0 });
    }
    if (app.thought === mine && app.dialog === 'review') render();
  });
  return true;
}
// With the game it belongs to, which may be over or waiting by now.
function keep(state, note) {
  const add = (rounds = []) => (rounds.some(({ deal }) => deal === state.dealNo) ? rounds : [...rounds, { deal: state.dealNo, ...note }].sort((a, b) => a.deal - b.deal));
  const its = (one) => one && !one.trial && !one.lesson && one.state.game === state.game && one.state.seed === state.seed && one.state.dealNo >= state.dealNo;
  if (its(app.held)) app.held = { ...app.held, hans: add(app.held.hans) };
  else if (its(app.game)) {
    app.game = { ...app.game, hans: add(app.game.hans) };
    if (app.game.slot && app.game.state.phase !== 'over') save(app.game.slot, app.game);
  } else if (app.ending?.game === state.game && app.ending.hans.match === state.seed) {
    app.ending.hans = { ...app.ending.hans, rounds: add(app.ending.hans.rounds), waits: false };
    const fresh = Raboj.spotless(app.ending.hans.rounds) ? Raboj.carve('curat') : [];
    if (fresh.length) Object.assign(app.ending, { notches: [...(app.ending.notches ?? []), ...fresh], cutting: false });
    if (app.screen === 'end') render();
    if (fresh.length && (app.screen !== 'end' || app.dialog)) notched(fresh);
  }
}
