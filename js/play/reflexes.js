// play/reflexes.js
// Popa prostu': cards go round by the clock, and anybody with four alike knocks
// as soon as they notice.

import { pace } from '../settings.js';
import { createRandom, mixSeed } from '../random.js';
import { leastUseful, reaction } from '../ai/popa.js';

export function addReflexes(run) {
  const { people, table, later, Rules, profiles, kind } = run;
  const knocks = {}; // Popa: who is about to knock

  // Popa prostu': cards go round, and anybody with four alike knocks as soon
  // as they notice. A knock waits for nobody's turn, so each has its own clock.
  function live() {
    const calm = run.state.options.pace === 'tihnit';
    people.forEach((id, seat) => {
      const may = id && !run.state.knocks.includes(seat) && (run.state.phase === 'knock' || Rules.hasFour(run.state.hands[seat]));
      if (!may) { clearTimeout(knocks[seat]); delete knocks[seat]; return; }
      if (knocks[seat]) return;
      knocks[seat] = setTimeout(() => { delete knocks[seat]; run.move({ type: 'knock', seat }); }, reaction(profiles[seat], Math.random) * (calm ? 3 : 1) * (run.state.phase === 'knock' ? 1 : 1.5));
    });
    if (run.state.phase !== 'play') { table.countdown(0); return; }
    if (run.state.turn === 0) {
      if (run.hint()) return;
      if (calm) return;
      const time = pace(Math.max(2000, 4000 - run.state.passes * 60));
      table.countdown(time);
      clearTimeout(run.timer);
      run.timer = setTimeout(() => run.move({ type: 'card', card: leastUseful(run.state.hands[0]) }), time);
      return;
    }
    table.countdown(0);
    later(Math.max(380, 720 - run.state.passes * 14) * (0.85 + Math.random() * 0.4), () => {
      const { turn } = run.state;
      run.move(kind.chooseMove(Rules.view(run.state, turn), profiles[turn], createRandom(mixSeed(run.state.seed ^ 0x5bd1e995, run.state.n))));
    });
  }
  function hush() { Object.keys(knocks).forEach((seat) => { clearTimeout(knocks[seat]); delete knocks[seat]; }); }

  Object.assign(run, { live, hush });
}
