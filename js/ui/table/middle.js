// ui/table/middle.js
// The middle of the table: the trick, the pack that is shuffled, cut and dealt
// from, and what is called out.

import { T } from '../../text.js';
import { cardBack, cardFace, h, part } from '../../dom.js';

export function addMiddle(table) {
  const { kind, onLast, people, places, marked, onHand } = table;
  const trick = part(`trick${kind.heap ? ' heap' : ''}`);
  const banner = h('p', { class: 'banner', 'aria-hidden': 'true' });
  const pile = part('pile');
  // The last trick, to be looked at once more, as anybody may ask to.
  const last = h('button', { type: 'button', class: 'taken', 'aria-label': T.table.last, title: T.table.last, hidden: true, onclick: () => onLast() }, cardBack(), cardBack());
  const deckEl = h('div', { class: 'deck', hidden: true, 'aria-hidden': 'true' }, h('div', { class: 'card half low' }, cardBack()), h('div', { class: 'card half high' }, cardBack()));

  // Cards already on the table stay as they are, so only the new one moves.
  // laid: whole hands instead, each in a fan before whoever had it.
  function showTrick(plays, trump, slam, laid, dull, turned) {
    const lay = turned && trick.querySelector('.thrown')?.style.getPropertyValue('--tilt'); // it's turned over where it lies
    trick.classList.toggle('laid', !!laid);
    const wanted = new Set([...plays, ...(laid ?? []).flatMap(({ cards }) => cards.map((card) => ({ card })))].map((p) => p.card));
    [...trick.children].forEach((c) => { if (!wanted.has(c.dataset.card) && !c.classList.contains('passing')) c.remove(); });
    plays.forEach(({ seat, card, hidden }, i) => {
      if (trick.querySelector(`[data-card="${card}"]`)) return;
      const item = h('div', { class: `card thrown from-${places[seat]}${slam ? ' slam' : ''}${slam === 2 ? ' hard' : ''}`, 'data-card': card }, hidden ? cardBack() : cardFace(card));
      if (card === marked && !hidden) item.classList.add('marked');
      item.style.setProperty('--tilt', `${((i * 37 + card.length * 23 + seat * 41) % 17) - 8}deg`);
      item.style.setProperty('--lap', Math.floor(i / people.length)); // a later round lies a little further
      trick.append(item);
      if (card === dull) { item.prepend(cardBack()); item.classList.add('dull'); }
      if (card === turned) { item.prepend(cardBack()); item.classList.add('revealed'); if (lay) item.style.setProperty('--tilt', lay); }
      if (seat === 0) table.leaves(item, card);
    });
    laid?.forEach(({ seat, cards }) => cards.forEach((card, i) => {
      if (trick.querySelector(`[data-card="${card}"]`)) return;
      const item = h('div', { class: `card thrown from-${places[seat]}`, 'data-card': card }, cardFace(card));
      item.style.setProperty('--at', i - (cards.length - 1) / 2);
      trick.append(item);
    }));
    const best = !laid && plays.length > 1 && kind.best(plays, trump, people.length);
    [...trick.children].forEach((c) => c.classList.toggle('best', c.dataset.card === best));
  }

  const collect = (winner) => trick.classList.add(`to-${places[winner]}`);
  function cleared() {
    trick.className = `trick${kind.heap ? ' heap' : ''}`;
    trick.replaceChildren();
  }

  // A card, face down, from one place to the next. style: who deals, since each
  // of them has a way of doing it. card: one that shows its face by mistake.
  function pass(from, to, n = 1, { style = '', card = null } = {}) {
    for (let i = 0; i < n; i++) {
      const item = h('div', { class: `card thrown passing from-${places[from]} on-${places[to]}${style ? ` by-${style}` : ''}${card ? ' shown' : ''}`, style: `margin: ${i * 5}px 0 0 ${i * 7}px; --wry: ${Math.round((Math.random() - 0.5) * 50)}deg` }, card ? cardFace(card) : cardBack());
      if (!card) item.addEventListener('animationend', () => item.remove(), { once: true });
      trick.append(item);
    }
  }

  // The whole pack, in front of somebody: mixing, cutting or knocked. null
  // puts it away. under: the card that's seen for a moment where it was cut.
  function deck(doing, seat, under = null) {
    deckEl.querySelector('.peek')?.remove();
    deckEl.hidden = doing === null;
    if (doing === null) return;
    deckEl.className = `deck by-${places[seat]}`;
    void deckEl.offsetWidth; // starts the animation again
    if (doing) deckEl.classList.add(doing);
    if (under) deckEl.querySelector('.high').append(h('span', { class: 'peek card' }, cardFace(under, '')));
  }
  // The player deals: each touch of the pack gives a packet, and held down it
  // goes on by itself.
  table.giving = null;
  function dealing(on) {
    clearInterval(table.giving);
    deckEl.classList.toggle('yours', on);
  }
  deckEl.addEventListener('pointerdown', (e) => {
    if (deckEl.classList.contains('yours')) {
      deckEl.setPointerCapture(e.pointerId);
      onHand();
      clearInterval(table.giving);
      table.giving = setInterval(onHand, 210);
    } else table.knock?.();
  });
  ['pointerup', 'pointercancel'].forEach((type) => deckEl.addEventListener(type, () => clearInterval(table.giving)));
  table.knock = null; // a knuckle on the pack, while that's what was asked

  table.bannerTimer = null;
  function announce(text) {
    banner.textContent = text;
    banner.classList.remove('show');
    void banner.offsetWidth; // starts the animation again
    banner.classList.add('show');
    clearTimeout(table.bannerTimer);
    table.bannerTimer = setTimeout(() => banner.classList.remove('show'), 1900);
  }

  Object.assign(table, { pile, trick, deckEl, last, banner, collect, cleared, dealing, pass, deck, announce, showTrick });
}
