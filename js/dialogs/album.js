// dialogs/album.js
// A round from the album, one trick at a time.

import { T } from '../text.js';
import { KINDS } from '../kinds.js';
import { button, cardFace, h, part, signed, suitImage } from '../dom.js';
import { isFull, keep, keyOf, inAlbum, kept, KEEPS, MOST, takeOut } from '../album.js';
import { playSound } from '../audio.js';
import { portrait } from '../speech.js';
import { app } from '../app.js';
import { open, over, render } from '../view.js';
import { today } from '../flow/saved.js';
import { pictured, shortName } from '../ui/parts.js';
import { tricksOf } from '../ui/told.js';

const signOfSum = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
const who = (people) => people.map((id) => (id ? T.people[id].name : T.you));

/** Under a round that's just been told again. */
export function keeper(state) {
  if (!KEEPS.includes(state.game) || app.game.lesson || app.game.trial) return null;
  if (inAlbum(keyOf(state))) return h('p', { class: 'soft in-album', role: 'status' }, h('img', { class: 'sign-of', src: 'images/icons/album.webp', alt: '' }), T.album.isIn);
  if (isFull()) return h('p', { class: 'soft' }, T.album.full(MOST));
  return button(signed('album', T.album.keep), () => { keep(state, app.game.people, today()); playSound('fila'); render(); }, 'plaque');
}

/** All of them, as a leaf of the results. */
export function album() {
  const rounds = kept();
  return {
    title: T.album.title,
    body: [
      rounds.length > 0 && h('p', { class: 'label' }, T.album.count(rounds.length, MOST)),
      h('p', { class: 'soft' }, rounds.length ? T.album.note : T.album.none),
      rounds.length > 0 && part('filed-rounds', rounds.map((one) => h('button', { type: 'button', class: 'filed-one', onclick: () => { app.filed = { key: one.key, at: 0 }; over('filed'); } },
        h('img', { src: `images/${pictured(one.game)}.webp`, alt: '', width: 320, height: 256, draggable: 'false' }),
        h('span', {}, h('b', {}, T.games[one.game].name), h('small', {}, T.album.when(one.day)), h('small', {}, who(one.people).slice(1).map(shortName).join(', '))),
        h('b', { class: 'came-to' }, one.change.map(signOfSum).join(' / '))))),
    ],
  };
}

export default {
  filed: () => {
    const one = kept().find(({ key }) => key === app.filed?.key);
    if (!one) return { title: T.album.title, body: [h('p', {}, T.album.none)] };
    const names = who(one.people);
    const { length } = one.people;
    const tricks = tricksOf(one, length);
    const at = Math.min(app.filed.at, tricks.length - 1);
    const { cards, winner, points, calls } = tricks[at];
    const top = winner === null ? null : KINDS[one.game].best(cards, one.trump, length);
    const step = (by) => { app.filed = { ...app.filed, at: at + by }; playSound('card'); render(); };
    const arrow = (sign, label, by, can) => { const b = button(sign, () => step(by), 'plaque small turner'); b.setAttribute('aria-label', label); b.disabled = !can; return b; };
    return {
      title: T.games[one.game].name,
      body: [
        h('p', { class: 'about-round' }, h('span', {}, one.trump && [`${T.table.trump}:`, suitImage(one.trump), T.suits[one.trump]]), h('span', {}, T.album.when(one.day))),
        part('faces', one.people.slice(1).map((id) => h('img', { src: portrait(id), alt: T.people[id].name, width: 300, height: 300 }))),
        part('turning', arrow('‹', T.album.before, -1, at > 0), h('p', { class: 'label', role: 'status' }, T.locks.tricks(at + 1, tricks.length)), arrow('›', T.album.after, 1, at < tricks.length - 1)),
        part('lately signs one-trick', cards.map(({ seat, card }, i) => h('figure', { class: card === top ? 'best' : '', style: `animation-delay: ${i * 130}ms` }, part('card', cardFace(card)), h('figcaption', {}, shortName(names[seat]))))),
        calls.map((call) => h('p', { class: 'called' }, `${names[call.seat]}: ${T.table.call(call.points, call.suit)}`)),
        h('p', {}, h('b', {}, winner === null ? T.review.ended : T.review.took(names[winner], winner === 0)), `. ${T.album.stands(points.join(' – '))}`),
        at === tricks.length - 1 && h('p', { class: 'label' }, T.album.came(one.change.map(signOfSum).join(' / '))),
      ],
      end: [button(signed('back', T.close), () => open(null), 'plaque away'), button(T.album.out, () => { takeOut(one.key); open(null); }, 'plaque')],
    };
  },
};
