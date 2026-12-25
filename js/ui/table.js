// ui/table.js
// The table for four: what's on it and how it moves. It shows a view() and
// reports what was tapped. It decides nothing about the game.

import { T } from '../text.js';
import { SUITS, sortCards, suitOf } from '../deck.js';
import { callFor, playable, winning } from '../games/cruce.js';
import { button, cardBack, cardFace, cardName, h, suitImage } from '../dom.js';
import { portrait, rareWords } from '../speech.js';

export const PLACES = ['me', 'left', 'top', 'right'];

export function createTable({ people, target, onBid, onCard, onPause, onRefused }) {
  const names = people.map((id) => (id ? T.people[id].name : T.you));
  const part = (cls, ...children) => h('div', { class: cls }, ...children);

  const score = h('p', { class: 'score' });
  const round = h('p', { class: 'round' });
  const trumpBox = part('trump');
  const bidBox = part('bid-now');
  const status = h('p', { class: 'status' });
  const trick = part('trick');
  const banner = h('p', { class: 'banner', 'aria-hidden': 'true' });
  const hand = h('div', { class: 'hand', role: 'group', 'aria-label': T.table.hand });
  const panel = part('panel');

  const seats = people.map((id, seat) => {
    if (!id) return null;
    const face = h('img', { class: 'face', src: portrait(id), alt: '', width: 300, height: 300, draggable: 'false' });
    const backs = part('backs');
    const tag = h('span', { class: 'tag' });
    const bubble = h('button', { type: 'button', class: 'bubble', hidden: true });
    const el = h('section', { class: `seat ${PLACES[seat]}`, 'aria-label': names[seat] },
      part('portrait', face, h('span', { class: 'dealer', title: T.table.deals, hidden: true }, suitImage('ghinda', T.table.deals)), tag),
      part('who', h('p', { class: 'name' }, names[seat]), backs), bubble);
    return { el, face, backs, tag, bubble, timer: null };
  });
  const mine = h('span', { class: 'tag mine' });

  const el = part('table',
    h('header', { class: 'bar' },
      h('button', { type: 'button', class: 'icon', 'aria-label': T.table.pause, onclick: onPause }, h('span', { 'aria-hidden': 'true' })),
      part('slate', score, round), bidBox, trumpBox),
    seats[2].el, seats[1].el, part('middle', trick, banner), seats[3].el,
    part('mine-side', panel, status, hand, mine),
    h('img', { class: 'lamp', src: 'images/things/lampa.webp', alt: '', width: 139, height: 340 }));

  let lifted = null;

  function showScore(view, showPoints) {
    score.replaceChildren(h('span', {}, T.we), h('b', {}, String(view.score[0])), h('span', {}, T.they), h('b', {}, String(view.score[1])));
    score.setAttribute('aria-label', T.table.scoreSpoken(...view.score));
    round.textContent = showPoints && view.phase !== 'bid' ? T.table.round(...view.points) : T.table.upTo(target);
    trumpBox.replaceChildren(h('span', {}, T.table.trump), view.trump ? suitImage(view.trump, T.suits[view.trump]) : h('i', {}, T.table.noTrump));
    trumpBox.classList.toggle('known', !!view.trump);
    bidBox.replaceChildren(...(view.bidder === null ? [] : [h('span', {}, names[view.bidder]), h('b', {}, T.table.said(view.bid, view.bidder === 0))]));
  }

  function showSeats(view) {
    seats.forEach((seat, i) => {
      const bid = view.bids[i];
      const text = view.phase === 'bid' && bid !== null ? (bid ? String(bid) : T.table.pass) : '';
      if (!seat) {
        mine.textContent = text;
        mine.hidden = !text;
        return;
      }
      seat.tag.textContent = text;
      seat.tag.hidden = !text;
      seat.tag.classList.toggle('high', !!bid && view.bidder === i);
      seat.el.classList.toggle('turn', view.turn === i && ['bid', 'play'].includes(view.phase));
      seat.el.querySelector('.dealer').hidden = view.dealer !== i;
      const count = view.counts[i];
      while (seat.backs.children.length > count) seat.backs.lastChild.remove();
      while (seat.backs.children.length < count) seat.backs.append(cardBack());
      seat.backs.setAttribute('aria-label', T.cardsLeft(count));
    });
  }

  // Cards already on the table stay as they are, so only the new one moves.
  function showTrick(plays, trump) {
    const wanted = new Map(plays.map((p) => [p.card, p]));
    [...trick.children].forEach((c) => { if (!wanted.has(c.dataset.card)) c.remove(); });
    plays.forEach(({ seat, card }) => {
      if (trick.querySelector(`[data-card="${card}"]`)) return;
      const cut = trump && plays.length > 1 && suitOf(card) === trump && suitOf(plays[0].card) !== trump;
      trick.append(h('div', { class: `card thrown from-${PLACES[seat]}${cut ? ' slam' : ''}`, 'data-card': card }, cardFace(card)));
    });
    const best = plays.length > 1 && winning(plays, trump).card;
    [...trick.children].forEach((c) => c.classList.toggle('best', c.dataset.card === best));
  }

  function whyNot(view, card) {
    if (view.phase !== 'play' || view.turn !== 0) return T.table.wait;
    const asked = suitOf(view.trick[0].card);
    if (view.hand.some((c) => suitOf(c) === asked)) return suitOf(card) === asked ? T.table.beat : T.table.follow(asked);
    return suitOf(card) === view.trump ? T.table.beat : T.table.cut;
  }

  function showHand(view, { taps, busy }) {
    const cards = sortCards(view.hand);
    const turn = view.phase === 'play' && view.turn === 0 && !busy;
    const can = turn ? playable(view.hand, view.trick, view.trump, view.options.mustBeat) : [];
    if (!turn || !can.includes(lifted)) lifted = null;
    const old = new Map([...hand.children].map((c) => [c.dataset.card, c]));
    const mid = (cards.length - 1) / 2;
    const all = cards.map((card, i) => {
      const item = old.get(card) ?? h('button', { type: 'button', class: 'card held', 'data-card': card }, cardFace(card));
      const ok = can.includes(card);
      item.style.setProperty('--i', i);
      item.style.setProperty('--off', i - mid);
      item.classList.toggle('off', turn && !ok);
      item.classList.toggle('can', ok);
      item.classList.toggle('lifted', card === lifted);
      item.setAttribute('aria-disabled', String(!ok));
      const call = ok && callFor(view.hand, card, view);
      item.classList.toggle('pair', !!call);
      item.onclick = () => {
        if (!ok) { onRefused(whyNot(view, card)); return; }
        if (taps === 'two' && lifted !== card) {
          lifted = card;
          hand.querySelectorAll('.lifted').forEach((c) => c.classList.remove('lifted'));
          item.classList.add('lifted');
          status.textContent = `${cardName(card)}. ${T.table.again}`;
          return;
        }
        lifted = null;
        onCard(card);
      };
      return item;
    });
    hand.style.setProperty('--gaps', Math.max(1, cards.length - 1));
    // Putting an element back where it is would start its animation again.
    if (all.length !== hand.children.length || all.some((c, i) => hand.children[i] !== c)) hand.replaceChildren(...all);
  }

  function showPanel(view, busy) {
    const bidding = view.phase === 'bid' && view.turn === 0 && !busy;
    panel.hidden = !bidding;
    if (!bidding) { panel.replaceChildren(); return; }
    if (panel.children.length) return;
    const values = [];
    for (let v = 1; v <= view.options.maxBid; v++) values.push(v);
    panel.replaceChildren(h('p', {}, T.table.yourBid), part('row',
      button(T.table.pass, () => onBid(0), 'pass'),
      values.map((v) => { const b = button(String(v), () => onBid(v), 'plaque'); b.disabled = v <= view.bid; return b; })));
  }

  function statusFor(view, busy) {
    if (busy || !['bid', 'play'].includes(view.phase)) return '';
    if (view.turn !== 0) return T.table.thinking(names[view.turn]);
    if (view.phase === 'bid') return '';
    if (!view.trump) return T.table.yourTrump;
    return view.trick.length ? T.table.yourTurn : T.table.yourLead;
  }

  // busy: something is still moving, or the trick is being looked at.
  function render(view, { plays = view.trick, busy = false, taps = 'one', showPoints = true } = {}) {
    showScore(view, showPoints);
    showSeats(view);
    showTrick(plays, view.trump);
    showHand(view, { taps, busy });
    showPanel(view, busy);
    status.textContent = statusFor(view, busy);
  }

  function collect(winner) {
    trick.classList.add(`to-${PLACES[winner]}`);
  }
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
    s.bubble.replaceChildren(...text.split(/([a-zăâîșț]+)/i).map((bit) => (words.some(([w]) => w === bit.toLowerCase()) ? h('u', {}, bit) : bit)));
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
  return { el, names, render, collect, cleared, speak, announce, tell, destroy };
}

// Fetched ahead, so no card appears blank.
export function preload(people) {
  const files = ['images/table-wide.webp', 'images/table-tall.webp', 'images/cards/verso-rosu.webp',
    ...SUITS.flatMap((s) => [`images/cards/semn-${s}.webp`, ...['as', '10', '4', '3', '2', '9'].map((r) => `images/cards/${s}-${r}.webp`)]),
    ...people.map((id) => portrait(id))];
  files.forEach((src) => { new Image().src = src; });
}
