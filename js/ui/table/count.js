// ui/table/count.js
// The slate and what stands beside it: the score, the trump, and the tricks
// each side has taken.

import { T } from '../../text.js';
import { cardBack, corn, h, minus, part, suitImage } from '../../dom.js';
import { pace } from '../../settings.js';
import { middleIn, still } from '../motion.js';

// A word that's filled in letter by letter.
export const spelt = ({ word, got }) => h('b', { class: 'spelt', role: 'img', 'aria-label': word.slice(0, got) || '0' }, [...word].map((letter, i) => h('i', { class: i < got ? 'got' : '' }, letter)));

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

  function showScore(view, showPoints) {
    if (own) {
      score.replaceChildren(h('span', {}, T.you), kind.corn ? corn() : '', kind.letters ? spelt(kind.letters(view, 0)) : h('b', {}, kind.purse(view, 0)));
    } else {
      score.replaceChildren(...sides.flatMap((name, i) => [h('span', {}, name), h('b', {}, minus(view.score[i]))]));
      score.setAttribute('aria-label', T.table.scoreSpoken(sides[0], view.score[0], sides[1], view.score[1]));
    }
    line.textContent = (showPoints && kind.line(view)) || T.table.upTo(target);
    boxes.replaceChildren(...kind.boxes(view, calls).filter(Boolean).map(({ label, value, suit }) => h('div', { class: `box${suit ? ' known' : ''}`, title: T.table.explains[label === T.table.trump ? 'trump' : kind.bidOf && value ? 'bid' : ''] },
      h('span', {}, label), suit ? suitImage(suit, T.suits[suit]) : h('b', {}, value))));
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
