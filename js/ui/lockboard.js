// ui/lockboard.js
// The table for a lock: four hands face up, or two, the trick between them, and what
// has to be reached. What's right is worked out in locks.js.

import { T } from '../text.js';
import { cardFace, cardName, h, part } from '../dom.js';
import { portrait, shortName } from '../speech.js';
import { playSound } from '../audio.js';
import { KINDS } from '../kinds.js';
import { placesFor } from './table.js';
import * as Locks from '../locks.js';

const THINK = 620;
const LOOK = 1000;

// people: ids by seat, the first null. onEnd({ open, helped, wrong }): wrong is
// the trick at which it was lost, counted from 1.
export function createBoard({ lock, people, onEnd, say }) {
  const known = new Map();
  const PLACES = placesFor(lock.hands.length);
  const words = T.games[lock.game ?? 'cruce'].table;
  let state = Locks.start(lock);
  let timer = null;
  let helped = false;
  let wrong = null;
  let shown = null; // the card that was pointed out
  let ended = false;
  let busy = true; // a card is on its way, or a trick is being looked at

  const trick = part('lock-trick');
  const status = h('p', { class: 'lock-status', role: 'status' });
  const stopper = h('button', { type: 'button', class: 'btn plaque small', hidden: true, onclick: () => play(Locks.STOP) }, h('img', { class: 'sign-of', src: 'images/maini/stau.webp', alt: '', draggable: 'false' }), T.games.septic.table.stop);
  const hands = PLACES.map(() => part('lock-hand'));
  const el = part('lock-table',
    PLACES.map((place, seat) => h('section', { class: `lock-seat at-${place}`, 'aria-label': seat ? T.people[people[seat]].name : T.you },
      seat > 0 && h('p', { class: 'lock-who' }, h('img', { src: portrait(people[seat]), alt: '', width: 300, height: 300 }), h('b', {}, shortName(T.people[people[seat]].name)), PLACES.length === 4 && seat === 2 && h('small', { class: 'mate' }, T.table.mate)),
      hands[seat])),
    trick, part('lock-told', status, stopper));

  el.style.setProperty('--held', lock.hands[0].length);

  function draw() {
    const mine = state.turn === 0 && !busy && !ended;
    const can = mine ? Locks.legal(state) : [];
    stopper.hidden = !can.includes(Locks.STOP);
    stopper.classList.toggle('advised', shown === Locks.STOP);
    hands.forEach((box, seat) => {
      box.replaceChildren(...state.hands[seat].map((card) => {
        if (seat) return part('card', cardFace(card));
        const ok = can.includes(card);
        return h('button', { type: 'button', class: `card mine-card${mine && !ok ? ' off' : ''}${card === shown ? ' advised' : ''}`, 'data-card': card, 'aria-disabled': String(!ok), onclick: () => (ok ? play(card) : refuse(mine, card)) }, cardFace(card));
      }));
      box.parentNode.classList.toggle('turn', state.turn === seat && !ended);
    });
    const { goal, got, tricks } = state;
    const sofar = goal.what === 'points' ? T.locks.got(got, goal.n) : T.locks.tricks(tricks.length + 1, lock.hands[0].length);
    const call = state.called && `${T.table.call(state.called.points, state.called.suit)} `;
    if (!ended) status.textContent = call ? `${call}${sofar}` : mine && can.includes(Locks.STOP) ? words.goOn : mine ? `${T.table.yourTurn}. ${sofar}` : sofar;
  }
  function lay({ seat, card }) {
    // Whoever goes on at Șeptic begins another layer.
    trick.append(h('div', { class: `card laid-${PLACES[seat]}`, 'data-card': card, style: `--lap: ${Math.floor(trick.children.length / PLACES.length)}` }, cardFace(card)));
    say(T.table.played(seat ? T.people[people[seat]].name : T.you, cardName(card)));
  }
  function refuse(mine, card) {
    playSound('no');
    if (!mine) status.textContent = T.table.wait;
    else status.textContent = lock.game === 'septic' ? words.mustCut : KINDS[lock.game ?? 'cruce'].why({ phase: 'play', hand: state.hands[0], trick: state.trick, trump: state.trump }, card);
  }

  function play(card) {
    const { turn } = state;
    if (turn === 0 && wrong === null && !Locks.right(state, known).includes(card)) wrong = state.tricks.length + 1;
    shown = null;
    busy = true;
    const before = state.tricks.length;
    state = Locks.give(state, card);
    if (card !== Locks.STOP) lay({ seat: turn, card });
    playSound(card === Locks.STOP ? 'tap' : state.called ? 'call' : 'card');
    draw();
    const full = state.tricks.length > before;
    clearTimeout(timer);
    timer = setTimeout(() => {
      // The last trick stays where it is, to be looked at.
      if (full && Locks.outcome(state) === null) {
        const { winner } = state.tricks.at(-1);
        trick.classList.add(`won-${PLACES[winner]}`);
        playSound('collect');
        timer = setTimeout(() => { trick.className = 'lock-trick'; trick.replaceChildren(); go(); }, 360);
      } else go();
    }, full ? LOOK : state.called ? LOOK : THINK);
  }
  function go() {
    const open = Locks.outcome(state);
    if (open !== null) {
      ended = true;
      draw();
      status.classList.add(open ? 'opened' : 'stuck');
      status.textContent = open ? (helped ? T.locks.openedHelped : T.locks.opened) : T.locks.stuck(wrong);
      say(status.textContent);
      playSound(open ? 'good' : 'bad');
      onEnd({ open, helped, wrong });
      return;
    }
    busy = state.turn !== 0;
    draw();
    if (busy) timer = setTimeout(() => play(Locks.answer(state, known)), THINK);
  }

  return {
    el,
    begin: go,
    // Points out the right card, or says that there's none any more.
    help() {
      if (ended || busy) return;
      const [card] = Locks.right(state, known);
      helped = true;
      if (!card) { status.textContent = T.locks.lost; playSound('no'); return; }
      shown = card;
      draw();
      status.textContent = card === Locks.STOP ? T.locks.stop : T.locks.give(card);
      say(status.textContent);
    },
    stop() { clearTimeout(timer); ended = true; },
  };
}

export const goalOf = ({ goal, hands }) => T.locks[hands.length === 2 ? 'alone' : 'goals'][goal.what](goal.n);
