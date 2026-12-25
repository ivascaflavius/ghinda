// play.js
// Runs a game of Cruce at the table: whose turn it is, how long things take,
// who says what. The rules are in games/cruce.js.

import { T } from './text.js';
import { getSettings, saveSettings } from './settings.js';
import { createRandom, mixSeed } from './random.js';
import { pointsOf } from './deck.js';
import * as Cruce from './games/cruce.js';
import { chooseMove } from './ai/cruce.js';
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

// game: { state, people: [null, left, partner, right], level }
export function startPlay(game, { onChange, onPause, onRound, onHint, say }) {
  const { people, level } = game;
  let { state } = game;
  let timer = null;
  let hurry = null;
  let paused = false;
  let looking = false; // a finished trick is still on the table
  const talk = createSpeech();
  const profiles = people.map((id) => id && profile(id, level));

  const table = createTable({
    people, target: state.options.target, onPause,
    onBid: (value) => move({ type: 'bid', value }),
    onCard: (card) => move({ type: 'card', card }),
    onRefused: (why) => { table.tell(why); say(why); playSound('no'); },
  });

  const pace = (ms) => ms * SPEED[getSettings().speed];
  const later = (ms, then) => { clearTimeout(timer); timer = setTimeout(then, pace(ms)); };
  const seen = () => Cruce.view(state, 0);

  function speak(seat, moment) {
    const id = people[seat];
    if (!id) return false;
    const line = talk(id, moment, getSettings().chatter);
    if (line) table.speak(seat, line, faceFor(id, moment), Math.max(2600, pace(3400)));
    return !!line;
  }

  function draw(extra = {}) {
    table.el.classList.toggle('signs', signsOn());
    table.render(seen(), { taps: tapsNow(), showPoints: getSettings().points, busy: looking || paused, ...extra });
  }

  // Tips, each shown once, the first time it's of use.
  function hint() {
    const { hints, seen: known } = getSettings();
    if (!hints) return false;
    const v = seen();
    const { hand, trick, trump } = v;
    let id = null;
    if (v.phase === 'bid') id = 'bid';
    else if (!trump) id = 'trump';
    else if (trick.length && Cruce.playable(hand, trick, trump).length < hand.length) id = 'follow';
    else if (!trick.length && hand.some((card) => Cruce.callFor(hand, card, v))) id = 'call';
    else if (trick.length > 1 && Cruce.winning(trick, trump).seat === 2) id = 'partner';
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
    if (state.phase === 'summary') { onRound(state); return; }
    if (state.phase === 'over') return;
    if (state.turn === 0) {
      if (hint()) return;
      if (state.phase === 'play') say(T.table.yourTurn);
      hurry = setTimeout(() => speak([1, 2, 3][Math.floor(Math.random() * 3)], 'grabeste'), HURRY);
      return;
    }
    later(THINK * (0.75 + Math.random() * 0.6), () => {
      const { turn } = state;
      // A chance of its own for each decision, so a game can be played again.
      const n = state.dealNo * 100 + state.tricks.length * 8 + state.trick.length * 2 + turn + (state.phase === 'bid' ? 50 : 0);
      move(chooseMove(Cruce.view(state, turn), profiles[turn], createRandom(mixSeed(state.seed ^ 0x5bd1e995, n))));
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

  function reactToBid(before, seat, value) {
    if (value > before.bid) speak(seat, 'licitez');
    else speak(seat, 'pas');
    say(T.table.bidOf(table.names[seat], value || T.table.pass));
  }

  function reactToTrick({ cards, winner }) {
    const sum = cards.reduce((total, { card }) => total + pointsOf(card), 0);
    say(T.table.takes(table.names[winner]));
    const lost = cards.find(({ seat, card }) => seat !== 0 && Cruce.teamOf(seat) !== Cruce.teamOf(winner) && pointsOf(card) >= 10);
    if (sum < 10) return;
    if (winner === 0) { if (lost && Math.random() < 0.5) speak(lost.seat, 'pierde_mana'); else speak(2, 'bravo'); } else if (lost && Math.random() < 0.45) speak(lost.seat, 'pierde_mana');
    else speak(winner, 'ia');
  }

  function move(step) {
    clearTimeout(timer);
    clearTimeout(hurry);
    const before = state;
    const seat = state.turn;
    state = Cruce.apply(state, step);
    onChange(state);
    if (step.type === 'bid') {
      if (state.redealt && state.dealNo !== before.dealNo) { table.announce(T.table.redealt); say(T.table.redealt); playSound('shuffle'); } else { playSound('chalk'); reactToBid(before, seat, step.value); }
      carryOn();
      return;
    }
    const cut = before.trick.length && step.card.startsWith(`${before.trump}-`) && !before.trick[0].card.startsWith(`${before.trump}-`);
    playSound(cut ? 'slam' : 'card');
    say(T.table.played(table.names[seat], cardName(step.card)));
    if (state.calls.length > before.calls.length) {
      const call = state.calls.at(-1);
      const text = T.table.call(call.points, call.suit);
      table.announce(text);
      say(`${table.names[seat]}: ${text}`);
      playSound('call');
      speak(seat, 'anunt');
    }
    if (state.tricks.length > before.tricks.length) {
      looking = true;
      const last = state.tricks.at(-1);
      reactToTrick(last);
      // The points go up when the cards are taken, not before.
      table.render({ ...seen(), phase: 'play', turn: -1, points: before.points, score: before.score }, { plays: last.cards, busy: true, showPoints: getSettings().points });
    }
    carryOn();
  }

  function nextDeal() {
    state = Cruce.apply(state, { type: 'next' });
    onChange(state);
    if (state.phase === 'over') return;
    playSound('shuffle');
    carryOn();
  }

  return {
    el: table.el,
    begin() {
      if (state.phase === 'bid' && state.dealNo === 0 && state.bids.every((b) => b === null)) { playSound('shuffle'); speak(2, 'start'); }
      carryOn();
    },
    afterRound() {
      // Who's glad and who isn't, said while the result is being read.
      const { team, kept } = state.summary;
      const { bidder } = state;
      const seat = people[bidder] ? bidder : 2;
      const moment = (Cruce.teamOf(seat) === team) === kept ? 'runda_buna' : 'runda_rea';
      return { id: people[seat], line: talk(people[seat], moment, getSettings().chatter), face: faceFor(people[seat], moment) };
    },
    nextDeal,
    names: table.names,
    pause() { paused = true; clearTimeout(timer); clearTimeout(hurry); },
    // Playing again without carrying on yet: the next step comes from elsewhere.
    free() { paused = false; },
    resume() { if (!paused) return; paused = false; if (looking) { looking = false; table.cleared(); } carryOn(); },
    redraw() { draw(); },
    stop() { paused = true; clearTimeout(timer); clearTimeout(hurry); table.destroy(); },
  };
}
