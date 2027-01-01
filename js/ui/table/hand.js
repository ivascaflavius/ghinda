// ui/table/hand.js
// The player's own cards: their order, the fan, and what a finger does with
// them.

import { T } from '../../text.js';
import { cardFace, cardName, h } from '../../dom.js';
import { getSettings, pace } from '../../settings.js';
import { away, glide, middleIn, shake, still } from '../motion.js';

export function addHand(table) {
  const { kind, size, onPick, trick, sorts, marked, onMove, onRefused } = table;
  const status = h('p', { class: 'status' });
  const hand = h('div', { class: 'hand', role: 'group', 'aria-label': T.table.hand });
  // For whoever keeps their cards as they came: puts them in order this once.
  const tidy = h('button', { type: 'button', class: 'asker tidy', 'aria-label': T.table.tidy, title: T.table.tidy, hidden: true, onclick: () => { if (!shownLast) return; arranged = inOrder(shownLast[0]); showHand(...shownLast); } }, h('img', { src: 'images/icons/carti.webp', alt: '', draggable: 'false' }));
  const inOrder = (view) => kind.sort(view.hand, view.trump);
  let advised = null;
  // Face down, they're all picked up at once by touching any of them.
  hand.addEventListener('pointerdown', () => { if (hand.classList.contains('down')) onPick(); });
  // The fan opens and closes with two fingers, or with the wheel.
  let open = 1;
  const fan = (by) => { open = Math.min(1, Math.max(0.55, open + by)); hand.style.setProperty('--open', open); };
  hand.addEventListener('wheel', (e) => { fan(e.deltaY > 0 ? -0.06 : 0.06); }, { passive: true });
  let apart = null;
  hand.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 2) { apart = null; return; }
    const now = Math.abs(e.touches[0].clientX - e.touches[1].clientX);
    if (apart !== null) fan((now - apart) / 260);
    apart = now;
  }, { passive: true });

  let lifted = null;
  let arranged = null; // the cards as the player has put them, until the next deal
  let released = null; // { card, box }: where a thrown card left the finger
  table.most = Math.min(kind.room ?? size, 7); // cards in the hand so far, by which it keeps its room

  // The player's card goes from its place in the hand, not from below the table.
  function leaves(item, card) {
    const held = hand.querySelector(`[data-card="${card}"]`);
    if (!held?.offsetWidth) return;
    const [x, y] = middleIn(trick, released?.card === card ? released.box : held.getBoundingClientRect());
    const side = released?.card === card ? released.side : 0;
    released = null;
    item.classList.add('mine');
    if (side) { // it lies a little to where it was thrown
      const by = Math.max(-26, Math.min(26, side / 6));
      item.style.setProperty('--x', `${6 + by}%`);
      item.style.setProperty('--r', `${3 + by * 0.7}deg`);
    }
    item.style.setProperty('--fx', `${x - item.offsetWidth / 2}px`);
    item.style.setProperty('--fy', `${y - item.offsetHeight / 2}px`);
    item.style.setProperty('--fr', `${Number(held.style.getPropertyValue('--off')) * 1.6}deg`);
    item.style.setProperty('--fs', held.offsetWidth / item.offsetWidth);
  }

  // Moved sideways, a card goes to another place in the hand. Thrown up the
  // table it's played, for those who switch that on: the faster, the harder.
  function throwable(item, card, allowed, give) {
    let from = null;
    const drop = () => { from = null; item.style.translate = ''; item.classList.remove('dragged', 'moved'); };
    const aside = (e) => !hand.classList.contains('down') && !kind.still && Math.abs(e.clientX - from.x) > Math.abs(e.clientY - from.y) * 1.2;
    item.onpointerdown = (e) => {
      if (e.button || hand.children.length < 2 && !getSettings().throws) return;
      from = { x: e.clientX, y: e.clientY, last: [], way: null };
      item.setPointerCapture(e.pointerId); // or a quick finger is off it before the first move
    };
    item.onpointermove = (e) => {
      if (!from) return;
      const [x, y] = [e.clientX - from.x, e.clientY - from.y];
      from.last = [...from.last.filter((p) => e.timeStamp - p.at < 90), { x: e.clientX, y: e.clientY, at: e.timeStamp }];
      if (!from.way) {
        if (Math.hypot(x, y) < 12) return;
        from.way = aside(e) ? 'aside' : getSettings().throws && allowed ? 'up' : null;
        if (!from.way) { from = null; return; }
      }
      item.classList.add('dragged');
      item.classList.toggle('moved', from.way === 'aside');
      item.style.translate = from.way === 'aside' && !hand.classList.contains('many') ? `${x}px -14px` : `${x}px ${y}px`;
    };
    item.onpointercancel = drop;
    item.onpointerup = (e) => {
      if (!from) return;
      const { last, way } = from;
      const up = from.y - e.clientY;
      const side = e.clientX - from.x;
      const time = Math.max(8, e.timeStamp - (last[0]?.at ?? 0));
      const speed = last.length > 1 ? (last[0].y - e.clientY) / time : 0; // pixels in a millisecond
      const box = item.getBoundingClientRect();
      if (way === 'up') released = { card, box, side };
      drop();
      if (!way) return; // a tap, which the click sees to
      item.dataset.moved = '1';
      setTimeout(() => { delete item.dataset.moved; }, 0);
      if (way === 'up') { if (up > 50) give(speed > 1.1, speed > 2.6); return; }
      const others = [...hand.children].filter((c) => c !== item);
      // On two rows it goes to the one it was put down on.
      const two = hand.classList.contains('many');
      const at = others.filter((c) => {
        const b = c.getBoundingClientRect();
        const rows = two ? Math.round((b.top - box.top) / (c.offsetHeight * 0.6)) : 0;
        return rows ? rows < 0 : b.left + b.width / 2 < box.left + box.width / 2;
      }).length;
      const order = others.map((c) => c.dataset.card);
      order.splice(at, 0, card);
      arranged = order;
      if (shownLast) showHand(...shownLast);
    };
  }
  let shownLast = null;
  let wasOwn = false;

  // loose: as they came from the pack, before they're put in order.
  // packAt: where the pack is, if cards may have been drawn from it.
  function showHand(view, how) {
    const { taps, busy, loose, packAt } = how;
    shownLast = [view, { ...how, packAt: null }];
    if (loose) arranged = null;
    const own = !sorts();
    if (wasOwn && !own) arranged = null; // switched on again
    wasOwn = own;
    // What's been drawn since goes where it belongs, by the others.
    if (arranged) arranged = [...arranged.filter((card) => view.hand.includes(card)), ...view.hand.filter((card) => !arranged.includes(card))];
    hand.classList.toggle('down', !!loose && view.hand.length > 0 && !kind.live);
    const cards = loose ? [...view.hand] : arranged ?? (own ? [...view.hand] : inOrder(view));
    tidy.hidden = !own || !!loose || cards.length < 3 || cards.join() === inOrder(view).join();
    const were = [...hand.children].map((c) => c.dataset.card);
    const changed = hand.offsetWidth > 0 && were.join() !== cards.join();
    const places = changed && new Map([...hand.children].map((c) => { const [x, y] = away(c); return [c, [c.offsetLeft + x, c.offsetTop + y]]; }));
    table.most = Math.max(table.most, Math.min(cards.length, 7));
    table.el.style.setProperty('--most', table.most);
    // On two rows once they'd leave too little of each for a finger.
    hand.classList.toggle('many', cards.length > (innerWidth < 350 ? 6 : 7));
    hand.style.setProperty('--cols', Math.ceil(cards.length / 2));
    const turn = view.phase === 'play' && view.turn === 0 && !busy;
    const can = turn ? kind.cards(view) : [];
    if (!can.includes(lifted)) lifted = null;
    const old = new Map([...hand.children].map((c) => [c.dataset.card, c]));
    old.forEach((c, card) => { if (!cards.includes(card)) c.remove(); });
    const mid = (cards.length - 1) / 2;
    const stay = cards.filter((card) => old.has(card));
    const sorting = were.filter((card) => stay.includes(card)).join() !== stay.join();
    // A card moved among the others would rise into the hand once more.
    if (sorting) old.forEach((c) => c.classList.remove('fresh'));
    cards.forEach((card, i) => {
      let item = old.get(card);
      if (!item) {
        item = h('button', { type: 'button', class: `card held fresh${card === marked ? ' marked' : ''}`, 'data-card': card }, cardFace(card));
        item.addEventListener('animationend', () => item.classList.remove('fresh'), { once: true });
      }
      const ok = can.includes(card);
      item.style.setProperty('--i', i);
      item.style.setProperty('--off', i - mid);
      item.classList.toggle('off', turn && !ok && !kind.still);
      item.classList.toggle('still', !!kind.still);
      item.classList.toggle('can', ok);
      item.classList.toggle('lifted', card === lifted);
      item.classList.toggle('pair', ok && kind.pair(view, card));
      item.classList.toggle('advised', ok && card === advised);
      item.setAttribute('aria-disabled', String(!ok));
      throwable(item, card, ok, (hard, wild) => { lifted = null; onMove({ type: 'card', card }, { hard }); if (wild) table.props.spill(); });
      item.onclick = () => {
        if (item.dataset.moved) return;
        if (!ok) { if (onRefused(turn ? kind.why(view, card) : T.table.wait) && turn) shake(item); return; }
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
    if (changed) [...hand.children].forEach((item, i) => {
      const was = places.get(item);
      if (was) {
        const [x, y] = [was[0] - item.offsetLeft, was[1] - item.offsetTop];
        if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
        const moved = sorting && were.indexOf(item.dataset.card) !== i;
        glide(item, [x, y], moved ? { ms: pace(560), delay: pace(28) * i, lift: item.offsetHeight * 0.22 } : { ms: pace(sorting ? 560 : 220) });
      } else if (packAt && stay.length && !loose) {
        const [x, y] = middleIn(hand, packAt);
        item.classList.remove('fresh');
        glide(item, [x - item.offsetLeft - item.offsetWidth / 2, y - item.offsetTop - item.offsetHeight / 2], { ms: pace(380) });
      }
    });
  }
  function turnUp() {
    if (!hand.classList.contains('down')) return;
    hand.classList.remove('down');
    if (still()) return;
    [...hand.children].forEach((c, i) => c.animate([{ rotate: 'y 90deg' }, { rotate: 'y 0deg' }], { duration: 190, delay: i * 28, easing: 'ease-out', fill: 'backwards' }));
  }

  // What the one looking on would give.
  function advise(card) {
    advised = card;
    hand.querySelectorAll('.held').forEach((c) => c.classList.toggle('advised', c.dataset.card === card));
  }

  // How long is left to choose a card.
  function countdown(ms) {
    hand.classList.remove('counting');
    if (!ms) return;
    void hand.offsetWidth;
    hand.style.setProperty('--time', `${ms}ms`);
    hand.classList.add('counting');
  }
  const tell = (text) => { status.textContent = text; };

  Object.assign(table, { tidy, status, hand, turnUp, advise, countdown, tell, leaves, showHand });
}
