// screens/gathering.js
// Before the next game of a fair, or of an evening.

import { T } from '../text.js';
import { getOptions } from '../settings.js';
import { KINDS } from '../kinds.js';
import { button, h, part, signed } from '../dom.js';
import { portrait } from '../speech.js';
import { gamesOf } from '../evening.js';
import { differing } from '../hosts.js';
import { go } from '../view.js';
import { atStall, beyond, hostAt, PARTIES } from '../flow/parties.js';
import { anotherFair, SIT_DOWN } from '../flow/starts.js';
import { inWords } from '../flow/table.js';
import { pictured } from '../ui/parts.js';

function gathering(id) {
  const { words, order, now, best } = PARTIES[id];
  const start = SIT_DOWN[id];
  const on = now();
  const games = order();
  const least = id === 'targ' ? 1 : 0;
  const host = id === 'targ' && hostAt(on, on.at);
  return part('paper',
    h('h2', {}, words.title),
    part('scroll', !(id === 'targ' && on.at > 0) && h('p', {}, words.text),
      on?.at > 0 && h('p', {}, words.score(on.won)),
      id === 'targ' && beyond(on) && part('beyond', h('p', { class: 'soft' }, words.beyond), button(signed('again', words.again), anotherFair, 'plaque small')),
      h('ol', { class: `stalls${games.length < 4 ? ' few' : ''}` }, games.map((one, i) => {
        const who = id === 'targ' ? hostAt(on, i) : gamesOf(on.week)[i].guest;
        const took = id !== 'targ' ? (i < on.at ? null : undefined) : i < on.at ? on.took?.[i] ?? null : undefined;
        return h('li', { class: i === (on?.at ?? 0) ? 'now' : took ? 'won' : took === false ? 'lost' : took === null ? 'gone' : '', 'aria-label': `${T.games[one].name}, ${T.people[who].name}${took === undefined || id !== 'targ' ? '' : `, ${took ? words.yours : words.theirs}`}` },
          h('span', {}, h('img', { src: `images/${pictured(one)}.webp`, alt: '', width: 320, height: 256 }), h('img', { class: 'who-with', src: portrait(who), alt: '', width: 300, height: 300 })),
          h('b', {}, T.games[one].name));
      })),
      host && part('quote', h('img', { src: portrait(host, on.at === 6 ? 'siret' : 'vesel'), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[host].name), h('span', {}, (on.at === 6 ? words.again7 : words.welcome)[host]))),
      h('p', { class: 'label' }, words.next(T.games[games[on?.at ?? 0]].name)),
      host && ((kind) => { const at = atStall(kind, host); const other = differing(kind, at, getOptions(kind.id)); return other.length > 0 && h('p', { class: 'soft' }, `${other.map(inWords(kind.id, at)).join('. ')}.`); })(KINDS[games[on.at]]),
      typeof best() === 'number' && best() >= least && h('p', { class: 'soft' }, words.best(best()))),
    part('row foot', button(signed('back', T.back), () => go(id === 'targ' ? 'map' : 'cover'), 'plaque away'), button(signed('play', on?.at > 0 ? words.go : words.start), start, 'red')));
}

export default {

  targ: () => gathering('targ'),
  sezatoare: () => gathering('sezatoare'),
};
