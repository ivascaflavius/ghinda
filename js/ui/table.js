// ui/table.js
// The table, for two or four: what's on it and how it moves. It shows a view()
// the way the game's kind describes it, and reports what was tapped. It
// decides nothing about the game.

import { T } from '../text.js';
import { button, cardBack, cardFace, cardName, h, suitImage } from '../dom.js';
import { portrait, rareWords } from '../speech.js';

export const placesFor = (count) => (count === 2 ? ['me', 'top'] : ['me', 'left', 'top', 'right']);

export function createTable({ kind, people, target, onMove, onPause, onRefused }) {
  const names = people.map((id) => (id ? T.people[id].name : T.you));
  const places = placesFor(people.length);
  const two = people.length === 2;
  const sides = two ? [T.you, names[1]] : [T.we, T.they];
  const part = (cls, ...children) => h('div', { class: cls }, ...children);

  const score = h('p', { class: 'score' });
  const line = h('p', { class: 'line' });
  const boxes = part('boxes');
  const status = h('p', { class: 'status' });
  const trick = part('trick');
  const banner = h('p', { class: 'banner', 'aria-hidden': 'true' });
  const hand = h('div', { class: 'hand', role: 'group', 'aria-label': T.table.hand });
  const panel = part('panel');
  const pile = part('pile');
  const actions = part('actions');
  const stock = part('stock', pile, actions);

  const seats = people.map((id, seat) => {
    if (!id) return null;
    const face = h('img', { class: 'face', src: portrait(id), alt: '', width: 300, height: 300, draggable: 'false' });
    const backs = part('backs');
    const tag = h('span', { class: 'tag' });
    const bubble = h('button', { type: 'button', class: 'bubble', hidden: true });
    const el = h('section', { class: `seat ${places[seat]}`, 'aria-label': names[seat] },
      part('portrait', face, h('span', { class: 'dealer', title: T.table.deals, hidden: true }, suitImage('ghinda', T.table.deals)), tag),
      part('who', h('p', { class: 'name' }, names[seat]), backs), bubble);
    return { el, face, backs, tag, bubble, timer: null };
  });
  const mine = h('span', { class: 'tag mine' });

  const el = part(`table${two ? ' two' : ''}`,
    h('header', { class: 'bar' },
      h('button', { type: 'button', class: 'icon', 'aria-label': T.table.pause, onclick: onPause }, h('span', { 'aria-hidden': 'true' })),
      part('slate', score, line), boxes),
    seats.map((s) => s?.el),
    part('middle', trick, !two && stock, banner), two && stock,
    part('mine-side', panel, status, hand, mine),
    h('img', { class: 'lamp', src: 'images/things/lampa.webp', alt: '', width: 139, height: 340 }));

  let lifted = null;

  function showScore(view, showPoints) {
    score.replaceChildren(...sides.flatMap((name, i) => [h('span', {}, name), h('b', {}, String(view.score[i]))]));
    score.setAttribute('aria-label', T.table.scoreSpoken(sides[0], view.score[0], sides[1], view.score[1]));
    line.textContent = (showPoints && kind.line(view)) || T.table.upTo(target);
    boxes.replaceChildren(...kind.boxes(view, names).filter(Boolean).map(({ label, value, suit }) => h('div', { class: `box${suit ? ' known' : ''}` },
      h('span', {}, label), suit ? suitImage(suit, T.suits[suit]) : h('b', {}, value))));
  }

  function showSeats(view) {
    seats.forEach((seat, i) => {
      const said = kind.tag(view, i);
      const tag = seat?.tag ?? mine;
      tag.textContent = said?.text ?? '';
      tag.hidden = !said;
      tag.classList.toggle('high', !!said?.high);
      if (!seat) return;
      seat.el.classList.toggle('turn', view.turn === i && ['bid', 'play'].includes(view.phase));
      seat.el.querySelector('.dealer').hidden = view.dealer !== i;
      const count = view.counts[i];
      while (seat.backs.children.length > count) seat.backs.lastChild.remove();
      while (seat.backs.children.length < count) seat.backs.append(cardBack());
      seat.backs.setAttribute('aria-label', T.cardsLeft(count));
    });
  }

  function showStock(view, busy) {
    const now = kind.pile?.(view);
    stock.hidden = !now;
    if (!now) return;
    const { count, up, closed } = now;
    pile.classList.toggle('empty', !count);
    pile.setAttribute('role', 'img');
    pile.setAttribute('aria-label', [T.table.pack(count), up && count && !closed && cardName(up)].filter(Boolean).join('. '));
    pile.replaceChildren(...(count ? [
      up && !closed && h('div', { class: 'card up' }, cardFace(up, '')),
      (count > 1 || !up || closed) && h('div', { class: 'card pack' }, cardBack()),
      closed ? h('b', { class: 'closed' }, T.table.closed) : h('b', { class: 'count' }, String(count)),
    ] : []).filter(Boolean));
    const can = (!busy && view.turn === 0 && view.phase === 'play' && kind.actions?.(view)) || [];
    const labels = can.map((a) => a.label).join();
    if (actions.dataset.now === labels) return;
    actions.dataset.now = labels;
    actions.replaceChildren(...can.map(({ label, move }) => button(label, () => onMove(move), 'plaque small')));
  }

  // Cards already on the table stay as they are, so only the new one moves.
  function showTrick(plays, trump, slam) {
    const wanted = new Set(plays.map((p) => p.card));
    [...trick.children].forEach((c) => { if (!wanted.has(c.dataset.card)) c.remove(); });
    plays.forEach(({ seat, card }, i) => {
      if (trick.querySelector(`[data-card="${card}"]`)) return;
      const item = h('div', { class: `card thrown from-${places[seat]}${slam ? ' slam' : ''}`, 'data-card': card }, cardFace(card));
      item.style.setProperty('--lap', Math.floor(i / people.length)); // a later round lies a little further
      trick.append(item);
    });
    const best = plays.length > 1 && kind.best(plays, trump);
    [...trick.children].forEach((c) => c.classList.toggle('best', c.dataset.card === best));
  }

  function showHand(view, { taps, busy }) {
    const cards = kind.sort(view.hand);
    const turn = view.phase === 'play' && view.turn === 0 && !busy;
    const can = turn ? kind.cards(view) : [];
    if (!can.includes(lifted)) lifted = null;
    const old = new Map([...hand.children].map((c) => [c.dataset.card, c]));
    old.forEach((c, card) => { if (!cards.includes(card)) c.remove(); });
    const mid = (cards.length - 1) / 2;
    cards.forEach((card, i) => {
      let item = old.get(card);
      if (!item) {
        item = h('button', { type: 'button', class: 'card held fresh', 'data-card': card }, cardFace(card));
        item.addEventListener('animationend', () => item.classList.remove('fresh'), { once: true });
      }
      const ok = can.includes(card);
      item.style.setProperty('--i', i);
      item.style.setProperty('--off', i - mid);
      item.classList.toggle('off', turn && !ok);
      item.classList.toggle('can', ok);
      item.classList.toggle('lifted', card === lifted);
      item.classList.toggle('pair', ok && kind.pair(view, card));
      item.setAttribute('aria-disabled', String(!ok));
      item.onclick = () => {
        if (!ok) { onRefused(turn ? kind.why(view, card) : T.table.wait); return; }
        if (taps === 'two' && lifted !== card) {
          lifted = card;
          hand.querySelectorAll('.lifted').forEach((c) => c.classList.remove('lifted'));
          item.classList.add('lifted');
          status.textContent = `${cardName(card)}. ${T.table.again}`;
          return;
        }
        lifted = null;
        onMove({ type: 'card', card });
      };
      // Moving an element starts its animation again, so only when it must.
      if (hand.children[i] !== item) hand.insertBefore(item, hand.children[i] ?? null);
    });
    hand.style.setProperty('--gaps', Math.max(1, cards.length - 1));
  }

  function showPanel(view, busy) {
    const now = !busy && view.turn === 0 && ['bid', 'play'].includes(view.phase) ? kind.panel(view) : null;
    panel.hidden = !now;
    if (!now) { panel.replaceChildren(); return; }
    if (panel.children.length) return;
    panel.replaceChildren(h('p', {}, now.title), part('row', now.buttons.map(({ label, move, kind: look = 'plaque', disabled }) => {
      const b = button(label, () => onMove(move), look);
      b.disabled = !!disabled;
      return b;
    })));
  }

  // busy: something is still moving, or the trick is being looked at.
  function render(view, { plays = view.trick, busy = false, taps = 'one', showPoints = true, slam = false } = {}) {
    showScore(view, showPoints);
    showSeats(view);
    showStock(view, busy);
    showTrick(plays, view.trump, slam);
    showHand(view, { taps, busy });
    showPanel(view, busy);
    if (busy || !['bid', 'play'].includes(view.phase)) status.textContent = '';
    else status.textContent = view.turn === 0 ? kind.status(view) : T.table.thinking(names[view.turn]);
  }

  const collect = (winner) => trick.classList.add(`to-${places[winner]}`);
  function cleared() {
    trick.className = 'trick';
    trick.replaceChildren();
  }

  function quiet(seat) {
    const s = seats[seat];
    clearTimeout(s.timer);
    s.bubble.hidden = true;
    s.face.src = portrait(people[seat]);
  }
  function speak(seat, text, face = 'normal', ms = 3200) {
    const s = seats[seat];
    seats.forEach((other, i) => { if (other && i !== seat && !other.bubble.hidden) quiet(i); });
    clearTimeout(s.timer);
    s.face.src = portrait(people[seat], face);
    const words = rareWords(text);
    s.bubble.replaceChildren(...text.split(/([a-záăâîșț]+)/i).map((bit) => (words.some(([w]) => w === bit.toLowerCase()) ? h('u', {}, bit) : bit)));
    s.bubble.hidden = false;
    s.bubble.classList.remove('meaning');
    s.bubble.onclick = () => {
      if (!words.length || s.bubble.classList.contains('meaning')) { quiet(seat); return; }
      s.bubble.classList.add('meaning');
      s.bubble.append(h('small', {}, words.map(([w, m]) => `${w} = ${m}`).join(', ')));
      clearTimeout(s.timer);
      s.timer = setTimeout(() => quiet(seat), 6000);
    };
    s.timer = setTimeout(() => quiet(seat), ms);
  }

  let bannerTimer = null;
  function announce(text) {
    banner.textContent = text;
    banner.classList.remove('show');
    void banner.offsetWidth; // starts the animation again
    banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.remove('show'), 1900);
  }
  const tell = (text) => { status.textContent = text; };

  function destroy() {
    clearTimeout(bannerTimer);
    seats.forEach((s) => s && clearTimeout(s.timer));
  }
  return { el, names, sides, render, collect, cleared, speak, announce, tell, destroy };
}

// Fetched ahead, so no card appears blank.
export function preload(deck, people) {
  const files = ['images/table-wide.webp', 'images/table-tall.webp', 'images/cards/verso-rosu.webp',
    ...deck.map((card) => `images/cards/${card}.webp`), ...people.map((id) => portrait(id))];
  files.forEach((src) => { new Image().src = src; });
}
