// ui/table.js
// The table, for two or four: what's on it and how it moves. It shows a view()
// the way the game's kind describes it, and reports what was tapped. It
// decides nothing about the game.

import { T } from '../text.js';
import { backImage, button, cardBack, cardFace, cardName, corn, h, minus, suitImage } from '../dom.js';
import { letterOf, pictureOf } from '../franceze.js';
import { portrait } from '../speech.js';
import { rareWords } from '../lexicon.js';
import { spoken } from '../tongue.js';
import { currentBack } from '../progress.js';
import { getSettings, pace } from '../settings.js';
import { away, glide, middleIn, shake, still } from './motion.js';
import { createProps } from './props.js';
import { same } from '../lesson.js';

// A word that's filled in letter by letter.
const spelt = ({ word, got }) => h('b', { class: 'spelt', role: 'img', 'aria-label': word.slice(0, got) || '0' }, [...word].map((letter, i) => h('i', { class: i < got ? 'got' : '' }, letter)));

// A hand doing what the button says, over the words.
const handed = (sign, label) => [h('img', { class: 'hand-of', src: `images/${sign.includes('/') ? sign : `maini/${sign}`}.webp`, alt: '', draggable: 'false' }), h('span', {}, label)];

export const placesFor = (count) => ({ 2: ['me', 'top'], 3: ['me', 'left', 'right'] })[count] ?? ['me', 'left', 'top', 'right'];

export function createTable({ kind, people, target, size = 1, onMove, onPause, onRefused, onToast, onEaten, onStolen, onFeast, onSpilt, onLast, onRules, onAsk, onHurry, onPick, onHand, onTally, onBack, onMeant, sorts = () => true, marked = null, told = null }) {
  const names = people.map((id) => (id ? T.people[id].name : T.you));
  // On the planks at the top there's room for "Vasile", not for "badea Vasile".
  const calls = names.map((name) => name.split(' ').at(-1));
  const places = placesFor(people.length);
  const two = people.length === 2;
  const own = kind.solo || people.length === 3; // everybody for themselves
  const packed = kind.pile && (kind.drawing?.(people.length) ?? true);
  const sides = own ? names : (two ? [T.you, calls[1]] : [T.we, T.they]);
  const part = (cls, ...children) => h('div', { class: cls }, ...children);

  // Tapped five times, somebody has a look at it.
  let taps5 = 0;
  // One tap on the slate shows the rules. Many quick ones, and Hans asks to be left alone.
  let ruled = null;
  function slateTapped() {
    clearTimeout(ruled);
    taps5++;
    if (taps5 === 5) onTally();
    const first = taps5 === 1;
    ruled = setTimeout(() => { taps5 = 0; if (first) onRules(); }, 330);
  }
  const score = h('p', { class: 'score' });
  const line = h('p', { class: 'line' });
  const boxes = part('boxes');
  const status = h('p', { class: 'status' });
  const trick = part(`trick${kind.heap ? ' heap' : ''}`);
  const strip = kind.strip && h('ul', { class: 'strip', 'aria-label': T.table.leftOver });
  const banner = h('p', { class: 'banner', 'aria-hidden': 'true' });
  const hand = h('div', { class: 'hand', role: 'group', 'aria-label': T.table.hand });
  const panel = part('panel');
  const pile = part('pile');
  const actions = part('actions');
  const stock = part('stock', pile, actions);
  // The last trick, to be looked at once more, as anybody may ask to.
  const last = h('button', { type: 'button', class: 'taken', 'aria-label': T.table.last, title: T.table.last, hidden: true, onclick: () => onLast() }, cardBack(), cardBack());

  const seats = people.map((id, seat) => {
    if (!id) return null;
    const face = h('img', { class: 'face', src: portrait(id), alt: '', width: 300, height: 300, draggable: 'false' });
    const backs = part('backs');
    const tag = h('span', { class: 'tag' });
    const purse = own ? part('purse') : null;
    const bubble = h('button', { type: 'button', class: 'bubble', hidden: true });
    const el = h('section', { class: `seat ${places[seat]}`, 'aria-label': names[seat] },
      part('portrait', face, h('span', { class: 'dealer', role: 'img', 'aria-label': T.table.deals, title: T.table.deals, hidden: true }, cardBack(), cardBack()), tag),
      part('who', h('p', { class: 'name' }, names[seat]), !own && !two && seat === 2 && h('small', { class: 'mate' }, T.table.mate), purse,
        // Where there's room they're held in a hand.
        part('holds', backs, h('img', { class: 'grip', src: `images/maini/tine-${id}.webp`, alt: '', draggable: 'false' }))), bubble);
    return { el, face, backs, tag, purse, bubble, timer: null };
  });
  const myPack = h('span', { class: 'dealer', role: 'img', 'aria-label': T.table.deals, title: T.table.deals, hidden: true }, cardBack(), cardBack());
  const deckEl = h('div', { class: 'deck', hidden: true, 'aria-hidden': 'true' }, h('div', { class: 'card half low' }, cardBack()), h('div', { class: 'card half high' }, cardBack()));
  const mine = h('span', { class: 'tag' });
  // Somebody looking on, who may be asked what they would do.
  const asker = h('button', { type: 'button', class: 'asker', 'aria-label': T.chibit.ask, title: T.chibit.ask, hidden: true, onclick: () => onAsk() }, h('img', { src: 'images/setari/vorba.webp', alt: '', draggable: 'false' }));
  // For whoever keeps their cards as they came: puts them in order this once.
  const tidy = h('button', { type: 'button', class: 'asker tidy', 'aria-label': T.table.tidy, title: T.table.tidy, hidden: true, onclick: () => { if (!shownLast) return; arranged = inOrder(shownLast[0]); showHand(...shownLast); } }, h('img', { src: 'images/icons/carti.webp', alt: '', draggable: 'false' }));
  const inOrder = (view) => kind.sort(view.hand, view.trump);
  // For a moment, on the easiest level.
  const back = h('button', { type: 'button', class: 'take-back', hidden: true, onclick: () => onBack() }, h('img', { src: 'images/maini/iau.webp', alt: '', draggable: 'false' }), T.table.takeBack);
  let advised = null;
  const steps = new WeakMap(); // button -> the move it makes

  // On a large screen: what each side has taken, in a pile of its own, and the
  // score of every round in chalk.
  const spots = own || two ? places.map((place) => place) : ['me', 'right'];
  const taken = kind.led ? spots.map((place) => h('button', { type: 'button', class: `haul at-${place}`, tabindex: -1, 'aria-hidden': 'true', title: T.table.last, onclick: () => onLast() })) : [];
  const rounds = h('ol', { class: 'rounds', 'aria-hidden': 'true' });
  function showPiles({ tricks, phase }) {
    taken.forEach((pile, side) => {
      const count = ['play', 'summary'].includes(phase) ? (tricks ?? []).filter(({ winner }) => (kind.Rules.teamOf?.(winner, people.length) ?? winner) === side).length : 0;
      if (pile.dataset.count === String(count)) return;
      pile.dataset.count = count;
      pile.replaceChildren(...Array.from({ length: Math.min(8, count) }, (_, i) => { const back = cardBack(); back.style.setProperty('--n', i); return back; }), count ? h('b', {}, String(count)) : '');
    });
  }
  function showRounds() {
    const points = (told?.() ?? []).slice(1, -1).slice(-4);
    if (rounds.dataset.now === JSON.stringify(points)) return;
    rounds.dataset.now = JSON.stringify(points);
    rounds.replaceChildren(...points.map((row) => h('li', {}, row.map((n) => h('span', {}, minus(n))))));
  }

  const leds = people.map((id, seat) => {
    const led = h('span', { class: 'led', role: 'img', hidden: true });
    seats[seat]?.el.querySelector('.portrait').append(led);
    return led;
  });
  const el = part(`table${two ? ' two' : ''}${people.length === 3 ? ' three' : ''} of-${kind.id}`,
    h('header', { class: 'bar' },
      h('button', { type: 'button', class: 'icon', 'aria-label': T.table.pause, onclick: onPause }, h('img', { src: 'images/icons/clepsidra.webp', alt: '', width: 79, height: 132, draggable: 'false' })),
      h('div', { class: 'slate', onclick: slateTapped }, score, line, rounds), boxes),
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
  let most = Math.min(kind.room ?? size, 7); // cards in the hand so far, by which it keeps its room
  el.style.setProperty('--most', most);
  el.style.setProperty('--verso', `url('${new URL(backImage(currentBack()), document.baseURI)}')`);
  el.style.setProperty('--dealt', size); // as many as the others hold, so nobody moves as theirs grow fewer

  function showScore(view, showPoints) {
    if (own) {
      score.replaceChildren(h('span', {}, T.you), kind.corn ? corn() : '', kind.letters ? spelt(kind.letters(view, 0)) : h('b', {}, kind.purse(view, 0)));
    } else {
      score.replaceChildren(...sides.flatMap((name, i) => [h('span', {}, name), h('b', {}, minus(view.score[i]))]));
      score.setAttribute('aria-label', T.table.scoreSpoken(sides[0], view.score[0], sides[1], view.score[1]));
    }
    line.textContent = (showPoints && kind.line(view)) || T.table.upTo(target);
    boxes.replaceChildren(...kind.boxes(view, calls).filter(Boolean).map(({ label, value, suit }) => h('div', { class: `box${suit ? ' known' : ''}`, title: T.table.explains[label === T.table.trump ? 'trump' : kind.id === 'cruce' && value ? 'bid' : ''] },
      h('span', {}, label), suit ? suitImage(suit, T.suits[suit]) : h('b', {}, value))));
  }

  function showSeats(view) {
    myPack.hidden = view.dealer !== 0;
    seats.forEach((seat, i) => {
      const said = kind.tag(view, i);
      const tag = seat?.tag ?? mine;
      tag.textContent = said?.text ?? '';
      tag.hidden = !said;
      tag.classList.toggle('high', !!said?.high);
      tag.classList.toggle('word', /\p{L}{3}/u.test(said?.text));
      if (!seat) return;
      seat.el.classList.toggle('turn', view.turn === i && ['bid', 'play'].includes(view.phase));
      seat.el.querySelector('.dealer').hidden = view.dealer !== i;
      seat.purse?.replaceChildren(kind.corn ? corn() : '', kind.letters ? spelt(kind.letters(view, i)) : h('b', {}, kind.purse(view, i)));
      const cards = kind.open?.(view, i);
      if (cards) { showOpen(seat, cards); return; }
      if (seat.backs.dataset.now) { seat.backs.replaceChildren(); seat.backs.dataset.now = ''; }
      seat.backs.classList.remove('open');
      const count = view.counts[i];
      while (seat.backs.children.length > count) seat.backs.lastChild.remove();
      while (seat.backs.children.length < count) seat.backs.append(cardBack());
      if (seat.backs.dataset.fan !== String(count)) { seat.backs.dataset.fan = count; [...seat.backs.children].forEach((back, i) => back.style.setProperty('--turn', i - (count - 1) / 2)); }
      seat.backs.dataset.count = count > 4 ? count : '';
      seat.backs.setAttribute('aria-label', T.cardsLeft(count));
    });
  }

  // Somebody's cards on the table, some of them perhaps still face down.
  function showOpen({ backs }, cards) {
    const now = cards.join();
    if (backs.dataset.now === now) return;
    backs.dataset.now = now;
    backs.classList.add('open');
    backs.classList.toggle('many', cards.length > 6);
    backs.setAttribute('role', 'img');
    backs.setAttribute('aria-label', cards.map((card) => (card ? cardName(card) : T.table.faceDown)).join(', '));
    backs.replaceChildren(...cards.map((card) => h('div', { class: 'card' }, card ? cardFace(card, '') : cardBack())));
  }

  // Who played first, and what everybody has to answer: a suit, or in Șeptic a
  // rank. It stays by them until the trick is taken.
  function showLed(plays) {
    const first = kind.led && plays[0];
    const sign = first && kind.led(first.card);
    leds.forEach((el, seat) => {
      const on = !!first && first.seat === seat;
      el.hidden = !on;
      if (!on || el.dataset.now === first.card) return;
      el.dataset.now = first.card;
      el.setAttribute('aria-label', T.table.led(sign.suit ? T.suits[sign.suit] : T.ranks[sign.rank]));
      el.replaceChildren(sign.suit ? suitImage(sign.suit) : letterOf(sign.rank));
    });
    return sign?.suit;
  }

  function showStrip(view) {
    strip?.replaceChildren(...kind.strip(view).map(({ label, left }) => h('li', { class: left ? '' : 'gone' }, h('b', {}, label), h('span', {}, `×${left}`))));
  }

  function showStock(view, busy, dealing) {
    const now = !dealing && kind.pile?.(view);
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
    // The pack can be touched too, to draw from it or to close it.
    const useful = can.find(({ move }) => ['draw', 'close'].includes(move.type));
    pile.classList.toggle('useful', !!useful);
    pile.title = useful?.label ?? '';
    pile.onclick = useful?.move.type === 'draw' ? () => onMove(useful.move) : null;
    const labels = can.map((a) => a.label).join();
    if (actions.dataset.now === labels) return;
    actions.dataset.now = labels;
    actions.replaceChildren(...can.map(({ label, move, sign }) => { const b = button(handed(sign, label), () => onMove(move), 'plaque small handed'); steps.set(b, move); return b; }));
  }

  // Cards already on the table stay as they are, so only the new one moves.
  // laid: whole hands instead, each in a fan before whoever had it.
  function showTrick(plays, trump, slam, laid, dull) {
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
      if (seat === 0) leaves(item, card);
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
    most = Math.max(most, Math.min(cards.length, 7));
    el.style.setProperty('--most', most);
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
      throwable(item, card, ok, (hard, wild) => { lifted = null; onMove({ type: 'card', card }, { hard }); if (wild) props.spill(); });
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

  function showPanel(view, busy) {
    const mineNow = (view.turn === 0 && ['bid', 'bet', 'play'].includes(view.phase)) || (kind.solo && view.phase === 'summary') || kind.watching?.(view) || (kind.live && ['play', 'knock'].includes(view.phase));
    const now = !busy && mineNow ? kind.panel(view, names) : null;
    panel.hidden = !now;
    if (!now) { panel.replaceChildren(); panel.dataset.now = ''; return; }
    // Drawing it again would lose the button somebody is on.
    const key = JSON.stringify([now.title, now.buttons.map((b) => [b.label, b.disabled, b.note, b.left])]);
    if (panel.dataset.now === key) return;
    panel.dataset.now = key;
    panel.classList.toggle('wide', !!now.wide);
    panel.replaceChildren(...[now.title && h('p', {}, now.title), now.note && h('p', { class: 'aside' }, now.note), part('row', now.buttons.map(({ label, move, kind: look = 'plaque', disabled, suit, card, note, sign, corn: worth, left }) => {
      // With a picture it stands on its words, as a tile.
      const picture = suit ? suitImage(suit) : card && h('span', { class: 'bit' }, part('card', cardFace(card, '')));
      const b = button(picture ? [picture, h('span', {}, label)] : sign ? handed(sign, label) : label, () => onMove(move), picture ? `${look} tile` : sign ? `${look} handed` : look);
      if (worth) b.append(h('small', {}, String(worth), corn()));
      if (left !== undefined) b.append(h('small', { class: 'may-be', 'aria-hidden': 'true' }, `×${left}`));
      if (note) b.append(h('small', { class: 'note' }, note));
      b.disabled = !!disabled;
      steps.set(b, move);
      return b;
    }))].filter(Boolean));
  }

  // busy: something is still moving, or the trick is being looked at.
  function render(view, { plays = kind.plays ? kind.plays(view) : view.trick, busy = false, taps = 'one', showPoints = true, slam = 0, dull = null, laid = null, dealing = false, ask: mayAsk = false } = {}) {
    asker.hidden = !mayAsk;
    showScore(view, showPoints);
    if (dealing) boxes.replaceChildren();
    last.hidden = dealing || !kind.led || !view.tricks?.length || !['play', 'summary'].includes(view.phase);
    showSeats(view);
    showPiles(view);
    showRounds();
    const packAt = !stock.hidden && !pile.classList.contains('empty') && pile.offsetWidth ? pile.getBoundingClientRect() : null;
    showStock(view, busy, dealing);
    showTrick(plays, view.trump, slam, laid, dull);
    showHand(view, { taps, busy, loose: dealing, packAt });
    showPanel(view, busy);
    showStrip(view);
    const leadSuit = showLed(plays);
    if (dealing) return; // the words are for whoever's dealing
    if (kind.live) status.textContent = !busy && (view.turn === 0 || view.phase === 'knock') && view.phase !== 'summary' ? kind.status(view, names) : '';
    else if (busy || !['bid', 'bet', 'play'].includes(view.phase)) status.textContent = '';
    else {
      status.textContent = view.turn === 0 ? kind.status(view, names) : T.table.thinking(names[view.turn]);
      if (view.turn === 0 && plays.length && kind.led && leadSuit) status.prepend(suitImage(leadSuit));
    }
  }

  // What a trick was worth, on its way to the count.
  function gain(points) {
    if (still() || !line.offsetWidth) return;
    const note = h('b', { class: 'gain', 'aria-hidden': 'true' }, `+${points}`);
    el.append(note);
    const [from, to] = [trick, line].map((one) => middleIn(el, one.getBoundingClientRect()));
    const at = ([x, y]) => `calc(${x}px - 50%) calc(${y}px - 50%)`;
    note.animate([{ translate: at(from), scale: 0.6, opacity: 0 }, { translate: at(from), scale: 1.25, opacity: 1, offset: 0.25 }, { translate: at(from), scale: 1.1, opacity: 1, offset: 0.45 }, { translate: at(to), scale: 0.55, opacity: 0.9 }], { duration: pace(900), easing: 'ease-in-out' })
      .onfinish = () => note.remove();
  }

  const collect = (winner) => trick.classList.add(`to-${places[winner]}`);
  function cleared() {
    trick.className = `trick${kind.heap ? ' heap' : ''}`;
    trick.replaceChildren();
  }

  const offerBack = (on) => { back.hidden = !on; status.hidden = on; };

  function quiet(seat) {
    const s = seats[seat];
    clearTimeout(s.timer);
    s.bubble.hidden = true;
    s.face.src = portrait(people[seat]);
  }
  function speak(seat, line, face = 'normal', ms = 3200) {
    const s = seats[seat];
    seats.forEach((other, i) => { if (other && i !== seat && !other.bubble.hidden) quiet(i); });
    clearTimeout(s.timer);
    s.face.src = portrait(people[seat], face);
    // In a language of their own it's told at once what it means.
    const { text, means, hidden, lang } = spoken(people[seat], line);
    const words = means || hidden ? [] : rareWords(text); // these are explained by a tap
    const marked = (what) => what.split(/([a-záéüăâîșț]+)/i).map((bit) => ((found) => (found ? h('u', { title: found[1] }, bit) : bit))(words.find(([w]) => w === bit.toLowerCase())));
    s.bubble.replaceChildren(...(lang ? [h('span', { lang }, text)] : marked(text)), ...(means ? [h('small', { class: 'means' }, means)] : []));
    s.bubble.hidden = false;
    s.bubble.classList.remove('meaning');
    s.bubble.classList.toggle('sealed', !!hidden);
    s.bubble.onclick = () => {
      if (!(words.length || hidden) || s.bubble.classList.contains('meaning')) { quiet(seat); return; }
      s.bubble.classList.add('meaning');
      s.bubble.append(h('small', hidden ? { class: 'means' } : {}, hidden ?? words.map(([w, m]) => `${w} = ${m}`).join(', ')));
      if (hidden) onMeant?.();
      clearTimeout(s.timer);
      s.timer = setTimeout(() => quiet(seat), 6000);
    };
    s.timer = setTimeout(() => quiet(seat), ms + (means || hidden ? 900 : 0));
  }

  const hush = () => seats.forEach((s, i) => { if (s && !s.bubble.hidden) quiet(i); });

  // Only the look on somebody's face.
  function look(seat, face, ms = 2200) {
    const s = seats[seat];
    if (!s || !s.bubble.hidden) return;
    clearTimeout(s.timer);
    s.face.src = portrait(people[seat], face);
    s.timer = setTimeout(() => { s.face.src = portrait(people[seat]); }, ms);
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
  let giving = null;
  function dealing(on) {
    clearInterval(giving);
    deckEl.classList.toggle('yours', on);
  }
  deckEl.addEventListener('pointerdown', (e) => {
    if (deckEl.classList.contains('yours')) {
      deckEl.setPointerCapture(e.pointerId);
      onHand();
      clearInterval(giving);
      giving = setInterval(onHand, 210);
    } else knock?.();
  });
  ['pointerup', 'pointercancel'].forEach((type) => deckEl.addEventListener(type, () => clearInterval(giving)));
  let knock = null; // a knuckle on the pack, while that's what was asked
  function turnUp() {
    if (!hand.classList.contains('down')) return;
    hand.classList.remove('down');
    if (still()) return;
    [...hand.children].forEach((c, i) => c.animate([{ rotate: 'y 90deg' }, { rotate: 'y 0deg' }], { duration: 190, delay: i * 28, easing: 'ease-out', fill: 'backwards' }));
  }
  function drum(seat) { if (!still()) seats[seat]?.face.animate([0, -2, 0, -2, 0, -2, 0].map((y) => ({ translate: `0 ${y}px` })), { duration: 900 }); }

  // The pack from the side, to be cut wherever it's touched.
  function edge(size, cut) {
    const strip = h('div', { class: 'edge', 'aria-hidden': 'true' }, Array.from({ length: size }, () => cardBack()));
    const at = (e) => { const box = strip.getBoundingClientRect(); return Math.max(3, Math.min(size - 3, Math.round((e.clientX - box.left) / box.width * size))); };
    const mark = (n) => [...strip.children].forEach((c, i) => c.classList.toggle('up', n !== null && i < n));
    strip.onpointermove = (e) => mark(at(e));
    strip.onpointerleave = () => mark(null);
    strip.onpointerdown = (e) => { strip.setPointerCapture(e.pointerId); mark(at(e)); };
    strip.onpointerup = (e) => cut(at(e));
    return strip;
  }
  // A question that isn't part of the game's own rules.
  function ask(question) {
    panel.hidden = !question;
    knock = question?.knock ?? null;
    deckEl.classList.toggle('waits', !!knock);
    panel.classList.remove('wide');
    panel.dataset.now = question ? 'ask' : '';
    panel.replaceChildren(...(question ? [h('p', {}, question.title), question.cut && edge(question.size, question.cut), part('row', question.buttons.map(({ label, act, sign }) => button(handed(sign, label), act, 'plaque handed')))].filter(Boolean) : []));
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

  // What the one looking on would give.
  function advise(card) {
    advised = card;
    hand.querySelectorAll('.held').forEach((c) => c.classList.toggle('advised', c.dataset.card === card));
  }

  // What has to be done in a lesson: a card, or one of the buttons.
  function point(move) {
    advise(move?.card ?? null);
    el.querySelectorAll('.panel .btn, .actions .btn').forEach((b) => b.classList.toggle('advised', !!move && !move.card && same(steps.get(b) ?? {}, move)));
  }

  // How long is left to choose a card.
  function countdown(ms) {
    hand.classList.remove('counting');
    if (!ms) return;
    void hand.offsetWidth;
    hand.style.setProperty('--time', `${ms}ms`);
    hand.classList.add('counting');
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
    clearTimeout(thumpTimer);
    clearInterval(giving);
    props.destroy();
    seats.forEach((s) => s && clearTimeout(s.timer));
  }
  return { el, names, sides, steal: props.steal, offerBack, render, collect, gain, cleared, turnUp, drum, dealing, speak, quiet, hush, look, pass, deck, ask, advise, point, thump, countdown, announce, tell, destroy };
}

// Fetched ahead, so no card appears blank.
const tableImage = () => `images/table-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp`;
export function preload(deck, people) {
  const files = [tableImage(), backImage(currentBack()),
    ...deck.map((card) => pictureOf(card)), ...people.map((id) => portrait(id))];
  files.forEach((src) => { new Image().src = src; });
}

// While somebody reads the menu, what they'll most likely need next is
// fetched, one picture after another so nothing they're waiting for is slowed.
const warmed = new Set();
export async function warm(files) {
  if (navigator.connection?.saveData) return;
  for (const src of [...files, tableImage()]) {
    if (warmed.has(src)) continue;
    warmed.add(src);
    await new Promise((done) => {
      const img = new Image();
      img.fetchPriority = 'low';
      img.onload = done;
      img.onerror = done;
      img.src = src;
    });
  }
}
