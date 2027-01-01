// play/trick.js
// A finished trick, or all that was laid down at once: looked at for a while,
// then taken.

import { T } from '../text.js';
import { pace, showsPoints } from '../settings.js';
import { playSound } from '../audio.js';

const COLLECT = 380;
export const REGRET = 1900; // how long there is to take a card back

export function addTrick(run) {
  const { level, even, kind, table, onChange, people, later } = run;
  run.hurried = null; // skips the rest of the look at a finished trick
  run.looking = null; // { to, ms }: a finished trick, or a card turned over, is still on the table
  // On the easiest level a card may be taken back, once a round.
  run.undo = null; // how it was before the card, while there's still time
  let tookBack = -1;
  const mayRegret = (before) => level === 'usor' && !even && !kind.live && !kind.solo && tookBack !== before.dealNo;

  function regret(before) {
    run.undo = before;
    table.offerBack(!!before);
  }
  function takeBack() {
    if (!run.undo || run.paused) return;
    clearTimeout(run.timer);
    run.state = run.undo;
    tookBack = run.state.dealNo;
    regret(null);
    run.looking = null;
    run.hurried = null;
    table.cleared();
    playSound('collect');
    onChange(run.state);
    const seat = people.length === 4 ? 2 : 1;
    table.speak(seat, T.table.takeIt[people[seat]], 'vesel', 2600);
    run.carryOn();
  }

  // Whoever has seen enough of a trick may tap it away, but not with the same
  // tap that finished it.
  function hurryOn() {
    if (!run.hurried || run.paused || performance.now() - run.hurried.since < 400) return false;
    const { go } = run.hurried;
    run.hurried = null;
    clearTimeout(run.timer);
    go();
    return true;
  }

  function finishTrick() {
    if (run.looking.laid) { layDown(run.looking); return; }
    const { to, ms, moment, gain } = run.looking;
    if (moment) { run.speak(moment.seat, moment.moment); run.looking.moment = null; }
    const go = () => {
      run.hurried = null;
      regret(null);
      if (gain > 0 && showsPoints(level)) table.gain(gain);
      table.collect(to);
      playSound('collect');
      later(COLLECT, () => { run.looking = null; table.cleared(); run.carryOn(); });
    };
    run.hurried = { go, since: performance.now() };
    later(run.undo ? Math.max(ms, REGRET / Math.min(1, pace(1))) : ms, go);
  }

  // Somebody laid down all they had, and the others do the same one after
  // another. A tap shows them all, and the next one takes them away.
  function layDown({ laid, to, view }) {
    const show = (n) => {
      const down = laid.slice(0, n);
      const has = (seat) => down.some((one) => one.seat === seat);
      table.render({ ...view, hand: has(0) ? [] : view.hand, counts: view.counts.map((c, seat) => (has(seat) ? 0 : c)) }, { plays: [], laid: down, busy: true, showPoints: showsPoints(level) });
    };
    const go = () => {
      run.hurried = null;
      table.collect(to);
      playSound('collect');
      later(COLLECT, () => { run.looking = null; table.cleared(); run.carryOn(); });
    };
    const next = (n) => {
      show(n);
      if (n > 1) playSound('card');
      const all = n === laid.length;
      run.hurried = { go: all ? go : () => next(laid.length), since: performance.now() };
      later(all ? 2600 : n > 1 ? 750 : 1500, all ? go : () => next(n + 1));
    };
    next(1);
  }

  Object.assign(run, { takeBack, hurryOn, finishTrick, regret, mayRegret });
}
