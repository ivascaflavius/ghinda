// play.js
// Runs a game at the table: whose turn it is, how long things take, who says
// what. The rules are in games/, and what each game shows is in kinds/.

import { T } from './text.js';
import { getSettings, saveSettings } from './settings.js';
import { createRandom, mixSeed } from './random.js';
import { KINDS } from './kinds.js';
import { profile } from './ai/characters.js';
import { createSpeech, faceFor } from './speech.js';
import { cardName } from './dom.js';
import { createTable } from './ui/table.js';
import { playSound } from './audio.js';

const SPEED = { tihnit: 1.6, normal: 1, iute: 0.5 };
const THINK = 750;
const LOOK = 1300; // how long a finished trick stays
const COLLECT = 380;
const HURRY = 22000;

const smallScreen = () => Math.min(innerWidth, innerHeight) < 600;
export const signsOn = () => getSettings().signs ?? smallScreen();
export const tapsNow = () => getSettings().taps ?? (smallScreen() && matchMedia('(pointer: coarse)').matches ? 'two' : 'one');

// game: { state, people: [null, ...ids by seat], level }
export function startPlay(game, { onChange, onPause, onRound, onHint, say }) {
  const { people, level } = game;
  let { state } = game;
  const kind = KINDS[state.game];
  const { Rules } = kind;
  let timer = null;
  let hurry = null;
  let paused = false;
  let looking = false; // a finished trick is still on the table
  const talk = createSpeech();
  const profiles = people.map((id) => id && profile(id, level));

  const table = createTable({
    kind, people, target: state.options.target, onPause, onMove: move,
    onRefused: (why) => { table.tell(why); say(why); playSound('no'); },
  });

  const pace = (ms) => ms * SPEED[getSettings().speed];
  const later = (ms, then) => { clearTimeout(timer); timer = setTimeout(then, pace(ms)); };
  const seen = () => Rules.view(state, 0);

  function speak(seat, moment) {
    const id = people[seat];
    if (!id) return false;
    const line = talk(id, moment, getSettings().chatter);
    if (line) table.speak(seat, line, faceFor(id, moment), Math.max(2600, pace(3400)));
    return !!line;
  }

  function draw() {
    table.el.classList.toggle('signs', signsOn());
    if (!looking) table.render(seen(), { taps: tapsNow(), showPoints: getSettings().points, busy: paused });
  }

  // Tips, each shown once, the first time it's of use.
  function hint() {
    const { hints, seen: known } = getSettings();
    const id = hints && kind.hint(seen());
    if (!id || known.includes(id)) return false;
    saveSettings({ seen: [...known, id] });
    onHint(id);
    return true;
  }

  function carryOn() {
    clearTimeout(timer);
    clearTimeout(hurry);
    if (paused) return;
    if (looking) { finishTrick(); return; }
    draw();
    if (state.phase === 'summary') { later(500, () => onRound(state)); return; }
    if (state.phase === 'over') return;
    if (state.turn === 0) {
      if (hint()) return;
      if (state.phase === 'play') say(kind.status(seen()) || T.table.yourTurn);
      hurry = setTimeout(() => speak(1 + Math.floor(Math.random() * (people.length - 1)), 'grabeste'), HURRY);
      return;
    }
    later(THINK * (0.75 + Math.random() * 0.6), () => {
      const { turn } = state;
      // A chance of its own for each decision, so a game can be played again.
      const n = state.dealNo * 1000 + state.tricks.length * 40 + state.trick.length * 4 + turn + (state.phase === 'bid' ? 500 : 0);
      move(kind.chooseMove(Rules.view(state, turn), profiles[turn], createRandom(mixSeed(state.seed ^ 0x5bd1e995, n))));
    });
  }

  function finishTrick() {
    const { winner } = state.tricks.at(-1);
    later(LOOK, () => {
      table.collect(winner);
      playSound('collect');
      later(COLLECT, () => { looking = false; table.cleared(); carryOn(); });
    });
  }

  function reactToTrick({ cards, winner }) {
    say(T.table.takes(table.names[winner]));
    if (!kind.big(cards.map((p) => p.card))) return;
    const lost = cards.find(({ seat, card }) => seat !== 0 && Rules.teamOf(seat) !== Rules.teamOf(winner) && kind.fat(card));
    if (lost && Math.random() < 0.5) speak(lost.seat, 'pierde_mana');
    else if (winner !== 0) speak(winner, 'ia');
    else if (people[2]) speak(2, 'bravo');
  }

  function move(step) {
    clearTimeout(timer);
    clearTimeout(hurry);
    const before = state;
    const seat = state.turn;
    state = Rules.apply(state, step);
    onChange(state);
    let slam = false;
    if (step.type === 'card') {
      slam = kind.slam(before, step);
      playSound(slam ? 'slam' : 'card');
      say(T.table.played(table.names[seat], cardName(step.card)));
      const call = state.calls?.length > before.calls?.length && state.calls.at(-1);
      if (call) {
        const text = T.table.call(call.points, call.suit);
        table.announce(text);
        say(`${table.names[seat]}: ${text}`);
        playSound('call');
        speak(seat, 'anunt');
      } else if (slam) speak(seat, 'taie');
    } else {
      const { announce, sound, moment, say: text = announce } = kind.react(before, state, seat, step, table.names);
      if (announce) table.announce(announce);
      if (sound) playSound(sound);
      if (moment) speak(seat, moment);
      if (text) say(text);
    }
    if (state.tricks.length > before.tricks.length && state.dealNo === before.dealNo) {
      looking = true;
      const last = state.tricks.at(-1);
      reactToTrick(last);
      // Points and new cards arrive when the trick is taken, not before.
      const still = Rules.view(before, 0);
      table.render({
        ...still, turn: -1, trump: state.trump,
        hand: still.hand.filter((card) => card !== step.card),
        counts: still.counts.map((n, i) => (i === seat && step.card ? n - 1 : n)),
      }, { plays: last.cards, busy: true, showPoints: getSettings().points, slam });
    } else if (slam) table.render(seen(), { taps: tapsNow(), showPoints: getSettings().points, busy: true, slam });
    carryOn();
  }

  return {
    el: table.el,
    kind,
    names: table.names,
    sides: table.sides,
    begin() {
      if (!state.dealNo && !state.tricks.length && !state.trick.length) { playSound('shuffle'); speak(people.length === 2 ? 1 : 2, 'start'); }
      carryOn();
    },
    // Who's glad and who isn't, said while the result is being read.
    afterRound() {
      const now = kind.mood(state);
      if (!now) return {};
      const id = people[now.seat];
      const moment = now.glad ? 'runda_buna' : 'runda_rea';
      return { id, line: talk(id, moment, getSettings().chatter), face: faceFor(id, moment) };
    },
    nextDeal() {
      state = Rules.apply(state, { type: 'next' });
      onChange(state);
      if (state.phase === 'over') return;
      table.cleared();
      playSound('shuffle');
      carryOn();
    },
    pause() { paused = true; clearTimeout(timer); clearTimeout(hurry); },
    // Playing again without carrying on yet: the next step comes from elsewhere.
    free() { paused = false; },
    resume() {
      if (!paused) return;
      paused = false;
      if (looking) { looking = false; table.cleared(); }
      carryOn();
    },
    redraw: draw,
    stop() { paused = true; clearTimeout(timer); clearTimeout(hurry); table.destroy(); },
  };
}
