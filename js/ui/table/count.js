// ui/table/count.js
// The slate and what stands beside it: the score, the trump, and the tricks
// each side has taken.

import { T } from '../../text.js';
import { cardBack, corn, h, minus, part, suitImage } from '../../dom.js';
import { pace } from '../../settings.js';
import { playSound } from '../../audio.js';
import { middleIn, still } from '../motion.js';

// A word that's filled in letter by letter.
export const spelt = ({ word, got }) => h('b', { class: 'spelt', role: 'img', 'aria-label': word.slice(0, got) || '0' }, [...word].map((letter, i) => h('i', { class: i < got ? 'got' : '' }, letter)));

// As much corn as somebody has, in a heap that grows.
export const heap = (n) => h('img', { class: 'heap-of', src: `images/things/gramada-${Number(n) > 24 ? 3 : Number(n) > 8 ? 2 : 1}.webp`, alt: T.corn, draggable: 'false', style: `--much: ${Math.min(1, Number(n) / 40)}` });

export function addCount(table) {
  const { kind, own, two, places, onTally, onRules, onLast, people, told, target, calls, sides } = table;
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
  const strip = kind.strip && h('ul', { class: 'strip', 'aria-label': T.table.leftOver });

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

  function showScore(view, showPoints, dealing) {
    if (own) {
      score.replaceChildren(h('span', {}, T.you), kind.corn ? heap(kind.purse(view, 0)) : '', kind.letters ? spelt(kind.letters(view, 0)) : h('b', {}, kind.purse(view, 0)));
    } else {
      score.replaceChildren(...sides.flatMap((name, i) => [h('span', {}, name), h('b', {}, minus(view.score[i]))]));
      score.setAttribute('aria-label', T.table.scoreSpoken(sides[0], view.score[0], sides[1], view.score[1]));
    }
    if (kind.corn) trade(view);
    line.textContent = (showPoints && kind.line(view)) || T.table.upTo(target);
    boxes.replaceChildren(...kind.boxes(view, calls).filter(Boolean).map(({ label, value, suit }) => h('div', { class: `box${suit ? ' known' : ''}`, title: T.table.explains[label === T.table.trump ? 'trump' : kind.bidOf && value ? 'bid' : ''] },
      h('span', {}, label), suit ? suitImage(suit, T.suits[suit]) : h('b', {}, value))));
    if (kind.trumps) showTrump(view, dealing);
  }

  // Kernels go from whoever lost them to whoever won them. What nobody at the
  // table gave comes from the middle.
  let had = null;
  function trade(view) {
    const now = table.people.map((_, seat) => Number(kind.purse(view, seat)));
    const change = had?.map((n, seat) => now[seat] - n);
    had = now;
    if (!change?.some(Boolean)) return;
    const moved = change.reduce((sum, n) => sum + Math.max(0, n), 0);
    playSound(moved > 4 ? 'multe' : 'putine', 0.12);
    if (still() || !table.el.isConnected) return;
    const place = (seat) => middleIn(table.el, (seat < 0 ? table.trick : seat ? table.seats[seat].purse : score).getBoundingClientRect());
    const from = change.flatMap((n, seat) => Array(Math.max(0, -n)).fill(seat));
    const to = change.flatMap((n, seat) => Array(Math.max(0, n)).fill(seat));
    const most = Math.min(14, Math.max(from.length, to.length));
    for (let i = 0; i < most; i++) {
      const pick = (list) => (list.length ? list[Math.floor((i * list.length) / most)] : -1);
      const [[x, y], [a, b]] = [place(pick(from)), place(pick(to))];
      const one = corn();
      one.alt = '';
      one.classList.add('kernel');
      table.el.append(one);
      const aside = ((i * 29) % 23) - 11;
      const at = (p, q) => `calc(${p}px - 50%) calc(${q}px - 50%)`;
      one.animate([{ translate: at(x + aside, y), rotate: '0deg', opacity: 0 }, { translate: at(x + aside, y), opacity: 1, offset: 0.12 }, { translate: at((x + a) / 2 + aside * 2, (y + b) / 2 + aside), offset: 0.55 }, { translate: at(a, b), rotate: `${aside * 30}deg`, opacity: 1, offset: 0.94 }, { translate: at(a, b), opacity: 0 }],
        { duration: pace(620), delay: i * 34, easing: 'cubic-bezier(.3, .6, .4, 1)', fill: 'backwards' }).onfinish = () => one.remove();
    }
  }

  // The trump, once it's known: large in the middle of the table, then off to
  // its own corner.
  let trumps = null; // of which round, and which. null: nothing was shown yet
  function showTrump({ dealNo, trump }, dealing) {
    const before = trumps;
    trumps = dealing ? '' : `${dealNo} ${trump ?? ''}`;
    if (dealing || !trump || before === null || before === trumps || still()) return;
    const small = boxes.querySelector('.known .suit');
    if (!small?.offsetWidth) return;
    const large = suitImage(trump);
    large.classList.add('great');
    table.el.append(large);
    table.el.classList.add('trump-comes'); // the small one waits for it
    const [from, to] = [table.trick, small].map((one) => middleIn(table.el, one.getBoundingClientRect()));
    const at = ([x, y]) => `calc(${x}px - 50%) calc(${y}px - 50%)`;
    large.animate([{ translate: at(from), scale: 0.4, opacity: 0 }, { translate: at(from), scale: 1.1, opacity: 1, offset: 0.2 }, { translate: at(from), scale: 1, opacity: 1, offset: 0.5 }, { translate: at(to), scale: 0.25, opacity: 1 }], { duration: pace(1350), easing: 'ease-in-out', fill: 'backwards',
      delay: table.banner.classList.contains('show') ? 1500 : 0 })
      .onfinish = () => { large.remove(); table.el.classList.remove('trump-comes'); };
  }

  function showStrip(view) {
    strip?.replaceChildren(...kind.strip(view).map(({ label, left }) => h('li', { class: left ? '' : 'gone' }, h('b', {}, label), h('span', {}, `×${left}`))));
  }

  // What a trick was worth, on its way to the count.
  function gain(points) {
    if (still() || !line.offsetWidth) return;
    const note = h('b', { class: 'gain', 'aria-hidden': 'true' }, `+${points}`);
    table.el.append(note);
    const [from, to] = [table.trick, line].map((one) => middleIn(table.el, one.getBoundingClientRect()));
    const at = ([x, y]) => `calc(${x}px - 50%) calc(${y}px - 50%)`;
    note.animate([{ translate: at(from), scale: 0.6, opacity: 0 }, { translate: at(from), scale: 1.25, opacity: 1, offset: 0.25 }, { translate: at(from), scale: 1.1, opacity: 1, offset: 0.45 }, { translate: at(to), scale: 0.55, opacity: 0.9 }], { duration: pace(900), easing: 'ease-in-out' })
      .onfinish = () => note.remove();
  }

  Object.assign(table, { slateTapped, score, line, rounds, boxes, taken, strip, gain, showScore, showPiles, showRounds, showStrip });
}
