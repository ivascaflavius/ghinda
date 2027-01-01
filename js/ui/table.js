// ui/table.js
// The table, for two or four: what's on it and how it moves. It shows a view()
// the way the game's kind describes it, and reports what was tapped. It decides
// nothing about the game. Each part of it has a file in ui/table/.

import { T } from '../text.js';
import { backImage, h, part, suitImage } from '../dom.js';
import { shortName } from '../speech.js';
import { currentBack } from '../progress.js';
import { createProps } from './props.js';
import { addSeats } from './table/seats.js';
import { addCount } from './table/count.js';
import { addMiddle } from './table/middle.js';
import { addPanel } from './table/panel.js';
import { addHand } from './table/hand.js';

export const placesFor = (count) => ({ 2: ['me', 'top'], 3: ['me', 'left', 'right'] })[count] ?? ['me', 'left', 'top', 'right'];

export function createTable({ kind, people, target, size = 1, onMove, onPause, onRefused, onToast, onEaten, onStolen, onFeast, onSpilt, onLast, onRules, onAsk, onHurry, onPick, onHand, onTally, onBack, onMeant, sorts = () => true, marked = null, told = null }) {
  // What its parts know of each other.
  const table = {
    kind, people, size, onTally, onRules, onLast, onAsk, onBack, told, onPick, target, onMove,
    marked, sorts, onRefused, onMeant, onHand,
  };
  const names = people.map((id) => (id ? T.people[id].name : T.you));
  // On the planks at the top there's room for "Vasile", not for "badea Vasile".
  const calls = names.map(shortName);
  const places = placesFor(people.length);
  const two = people.length === 2;
  const own = kind.solo || people.length === 3; // everybody for themselves
  const packed = kind.pile && (kind.drawing?.(people.length) ?? true);
  const sides = own ? names : (two ? [T.you, calls[1]] : [T.we, T.they]);
  Object.assign(table, { own, two, places, names, calls, sides });
  addSeats(table);
  addCount(table);
  addMiddle(table);
  addPanel(table);
  addHand(table);
  const {
    score, line, rounds, boxes, seats, trick, deckEl, stock, last, banner, taken, panel, strip,
    myPack, leds, tidy, status, back, mine, asker, hand, pile,
  } = table;

  const el = part(`table${two ? ' two' : ''}${people.length === 3 ? ' three' : ''} of-${kind.id}`,
    h('header', { class: 'bar' },
      h('button', { type: 'button', class: 'icon', 'aria-label': T.table.pause, onclick: onPause }, h('img', { src: 'images/icons/clepsidra.webp', alt: '', width: 79, height: 132, draggable: 'false' })),
      h('div', { class: 'slate', onclick: table.slateTapped }, score, line, rounds), boxes),
    seats.map((s) => s?.el),
    part('middle', trick, deckEl, !two && stock, last, banner), two && stock, taken,
    part('mine-side', panel, strip, part('words', part('by-left', myPack, leds[0], tidy), part('middle-words', status, back), part('by-right', mine, asker)), hand));

  const props = createProps({ people, packed, onToast, onEaten, onStolen, onFeast, onSpilt });
  el.prepend(props.el);
  // A tap anywhere that isn't for something else: no need to wait any longer.
  el.addEventListener('click', (e) => { if (!e.target.closest('button, .prop, .slate')) onHurry(); });
  // Twice on the bare table, or the wheel turned back: what was there before.
  const before = () => { if (!last.hidden) onLast(); };
  el.addEventListener('dblclick', (e) => { if (!e.target.closest('button, .prop, .hand, .slate')) before(); });
  let turned = 0;
  el.addEventListener('wheel', (e) => {
    if (e.target.closest('.hand') || e.deltaY >= 0 || e.timeStamp - turned < 1200) return;
    turned = e.timeStamp;
    before();
  }, { passive: true });
  // A trick may also be pulled in, as at a real table.
  let pull = null;
  el.addEventListener('pointerdown', (e) => {
    const box = trick.getBoundingClientRect();
    pull = Math.abs(e.clientX - box.left - box.width / 2) < box.width * 1.4 && Math.abs(e.clientY - box.top - box.height / 2) < box.height && !e.target.closest('button') ? e.clientY : null;
  });
  el.addEventListener('pointerup', (e) => { if (pull !== null && e.clientY - pull > 40) onHurry(); pull = null; });
  el.style.setProperty('--most', table.most);
  el.style.setProperty('--verso', `url('${new URL(backImage(currentBack()), document.baseURI)}')`);
  el.style.setProperty('--dealt', size); // as many as the others hold, so nobody moves as theirs grow fewer

  // busy: something is still moving, or the trick is being looked at.
  function render(view, { plays = kind.plays ? kind.plays(view) : view.trick, busy = false, taps = 'one', showPoints = true, slam = 0, dull = null, turned = null, laid = null, dealing = false, ask: mayAsk = false } = {}) {
    asker.hidden = !mayAsk;
    table.showScore(view, showPoints, dealing);
    if (dealing) boxes.replaceChildren();
    last.hidden = dealing || !kind.led || !view.tricks?.length || !['play', 'summary'].includes(view.phase);
    table.showSeats(view);
    table.showPiles(view);
    table.showRounds();
    const packAt = !stock.hidden && !pile.classList.contains('empty') && pile.offsetWidth ? pile.getBoundingClientRect() : null;
    table.showStock(view, busy, dealing);
    table.showTrick(plays, view.trump, slam, laid, dull, turned);
    table.showHand(view, { taps, busy, loose: dealing, packAt });
    table.showPanel(view, busy);
    table.showStrip(view);
    const leadSuit = table.showLed(plays);
    if (dealing) return; // the words are for whoever's dealing
    if (kind.live) status.textContent = !busy && (view.turn === 0 || view.phase === 'knock') && view.phase !== 'summary' ? kind.status(view, names) : '';
    else if (busy || !['bid', 'bet', 'play'].includes(view.phase)) status.textContent = '';
    else {
      status.textContent = view.turn === 0 ? kind.status(view, names) : T.table.thinking(names[view.turn]);
      if (view.turn === 0 && plays.length && kind.led && leadSuit) status.prepend(suitImage(leadSuit));
    }
  }

  // A fist on the table: everything on it jumps a little.
  let thumpTimer = null;
  function thump(ms) {
    clearTimeout(thumpTimer);
    el.classList.remove('thump');
    thumpTimer = setTimeout(() => {
      el.classList.add('thump');
      thumpTimer = setTimeout(() => el.classList.remove('thump'), 450);
    }, ms);
  }

  function destroy() {
    clearTimeout(table.bannerTimer);
    clearTimeout(thumpTimer);
    clearInterval(table.giving);
    props.destroy();
    seats.forEach((s) => s && clearTimeout(s.timer));
  }

  Object.assign(table, { el, props });
  return { el, names, sides, steal: props.steal, offerBack: table.offerBack, render, collect: table.collect, gain: table.gain, cleared: table.cleared, turnUp: table.turnUp, drum: table.drum, dealing: table.dealing, speak: table.speak, quiet: table.quiet, hush: table.hush, look: table.look, pass: table.pass, deck: table.deck, ask: table.ask, advise: table.advise, point: table.point, thump, countdown: table.countdown, announce: table.announce, tell: table.tell, destroy };
}
