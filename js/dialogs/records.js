// dialogs/records.js
// Records, the tally stick and "Cum joci tu": three leaves of the same book.
// And what can be done with all that was saved.

import { T } from '../text.js';
import { getRecord, getSettings, wipe } from '../settings.js';
import { KINDS } from '../kinds.js';
import { button, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import * as Raboj from '../raboj.js';
import { album } from './album.js';
import { SLIPS } from '../hindsight.js';
import * as Habits from '../habits.js';
import { app } from '../app.js';
import { go, open, over, render, tabs } from '../view.js';
import { chooseFile, saveFile } from '../flow/files.js';
import { ORDER, today } from '../flow/saved.js';
import { planks, shelf } from '../ui/parts.js';
import { hansQuote } from '../ui/told.js';
import { sticks } from '../ui/stick.js';

const results = {
  album,
  records: () => {
    const levels = Object.keys(T.setup.levels);
    const rows = Object.keys(KINDS).map((id) => [id, levels.map((level) => getRecord(id, level))]).filter(([, list]) => list.some((r) => r.played));
    const best = Progress.getBest();
    return {
      title: T.records.title,
      body: [
        rows.length ? h('table', {},
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, T.records.game), levels.map((level) => h('th', { scope: 'col' }, T.setup.levels[level])))),
          h('tbody', {}, rows.map(([id, list]) => h('tr', {}, h('th', { scope: 'row' }, T.games[id].name), list.map(({ won, played }) => h('td', {}, played ? `${won}/${played}` : '–')))))) : part('nothing-yet', h('img', { src: 'images/things/pisica.webp', alt: '', draggable: 'false' }), h('p', {}, T.records.none), button(signed('play', T.records.first), () => go(getSettings().from ? 'chest' : 'origin'), 'red')),
        best.streak > 0 && h('p', {}, T.records.streak(best.streak)),
        best.bid > 0 && h('p', {}, T.records.bid(best.bid)),
        best.lies > 0 && h('p', {}, T.records.lies(best.lies)),
        best.wedding > 0 && h('p', {}, T.fair.best(best.wedding)),
        h('p', { class: 'soft' }, T.records.fileNote),
        app.problem && h('p', { class: 'problem', role: 'alert' }, app.problem),
        part('alike', ...[['keep', 'save', saveFile], ['take', 'load', chooseFile], ['restart', 'wipe', () => over('wipe')]].map(([sign, name, go]) => button(signed(sign, T.records[name]), go, 'plaque small'))),
      ],
    };
  },
  tally: () => ({
    title: T.raboj.title,
    body: [
      h('p', { class: 'label' }, T.raboj.count(Raboj.cut(), Raboj.NOTCHES.length)),
      h('p', { class: 'soft' }, T.raboj.note),
      sticks(),
      h('ul', { class: 'notches' }, Raboj.NOTCHES.map((id) => {
        const done = Raboj.has(id);
        return h('li', { class: done ? 'cut' : '' }, h('img', { src: `images/raboj/${id}.webp`, alt: done ? T.raboj.done : '', draggable: 'false' }), h('span', {}, done || !Raboj.HIDDEN.includes(id) ? T.raboj.notches[id] : T.raboj.hidden[id]));
      })),
    ],
  }),
  habits: () => {
    const { bids, mates } = Habits.habits();
    const one = (n) => T.habits.number(n);
    const games = ORDER.filter((id) => Habits.gamesPlayed().includes(id));
    if (!games.includes(looked.game)) looked.game = 'toate';
    const every = looked.game === 'toate';
    const own = every || !!KINDS[looked.game].bidOf; // what's only known where there's bidding
    const seen = Object.keys(SLIPS).filter((id) => every || id === looked.game).map((id) => ({ id, ...Habits.habits(id) })).filter((one) => one.seen);
    return {
      title: T.habits.title,
      body: [
        games.length > 1 && shelf(T.habits.which, { toate: T.habits.every, ...Object.fromEntries(games.map((id) => [id, T.games[id].name])) }, looked.game, (id) => { looked = { ...looked, game: id, at: null }; render(true); }),
        !bids && !mates.length && !seen.length && !games.length && h('p', {}, T.habits.none),
        games.length > 0 && overTime(every ? null : looked.game, own),
        own && bids && h('section', { class: 'habit' }, h('h3', {}, T.habits.bids), h('table', {}, h('tbody', {}, [[T.habits.said, one(bids.said)], [T.habits.made, one(bids.made)], [T.habits.kept, T.habits.of(bids.kept, bids.n)]].map(([label, value]) => h('tr', {}, h('th', { scope: 'row' }, label), h('td', {}, value))))), h('p', {}, T.habits.verdict[bids.verdict])),
        every && mates.length > 0 && h('section', { class: 'habit' }, h('h3', {}, T.habits.mates), h('ul', { class: 'said' }, mates.map(({ id, won, played }) => h('li', {}, h('img', { src: portrait(id), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[id].name), h('span', {}, T.habits.won(won, played))))))),
        seen.length > 0 && h('section', { class: 'habit' }, h('h3', {}, T.habits.hans), hansQuote(seen.some(({ slip }) => slip) ? 'banuitor' : 'normal',
          seen.map(({ id, seen: rounds, clean, slip }) => h('span', { class: 'at-game' }, every && h('strong', {}, `${T.games[id].name}. `), `${T.habits.seen(rounds, clean)} ${slip ? T.habits.slips[slip] : rounds < Habits.ENOUGH ? T.habits.more : T.habits.mixed}`)))),
        h('p', { class: 'soft' }, T.habits.note),
      ],
    };
  },
};
let looked = { game: 'toate', by: 'weeks', at: null };
function overTime(game, own) {
  const words = T.habits.time;
  const { columns, trends } = Habits.history(today(), looked.by, game);
  const most = Math.max(4, ...columns.map(({ played }) => played));
  const at = columns.find(({ from }) => from === looked.at) ?? columns.findLast(({ played }) => played) ?? columns.at(-1);
  const told = ({ from, won, played }) => `${words[looked.by === 'months' ? 'month' : 'week'](from)}: ${played ? words.won(won, played) : words.nothing}`;
  const bar = (cls, n) => n > 0 && h('i', { class: cls, style: `--part: ${(n / most) * 96}` });
  const rows = Object.entries(trends).filter(([what, trend]) => trend && (what === 'games' || (what === 'rounds' ? !game || game in SLIPS : own)));
  const part100 = (n) => `${Math.round(n * 100)}%`;
  return h('section', { class: 'habit' },
    h('h3', {}, words.title),
    planks(words.by, looked.by, (by) => { looked = { ...looked, by, at: null }; render(); }),
    h('ul', { class: 'weeks' }, columns.map((one) => h('li', {}, h('button', { type: 'button', 'aria-pressed': String(one === at), 'aria-label': told(one), title: told(one), onclick: () => { looked = { ...looked, at: one.from }; render(); } }, bar('lost', one.played - one.won), bar('won', one.won))))),
    h('p', { class: 'label', role: 'status' }, told(at)),
    h('p', { class: 'key', 'aria-hidden': 'true' }, h('span', {}, words.green), h('span', { class: 'rest' }, words.rest)),
    rows.length > 0 ? h('table', { class: 'trend' },
      h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, words.then), h('th', { scope: 'col' }, words.now[looked.by]))),
      h('tbody', {}, rows.map(([what, { then, now }]) => h('tr', {}, h('th', { scope: 'row' }, words.rows[what]), h('td', {}, part100(then)), h('td', {}, part100(now)))))) : h('p', { class: 'soft' }, words.soon));
}

export default {
  records: () => {
    const has = { records: 'raboj/prima', tally: 'icons/raboj', habits: 'setari/indicii', album: 'icons/album' };
    return { ...results[app.leaf](), top: tabs(T.records.title, has, { records: T.records.title, tally: T.raboj.title, habits: T.habits.title, album: T.album.title }, app.leaf, (id) => { app.leaf = id; app.problem = null; }) };
  },
  wipe: () => ({
    title: T.records.wipe,
    body: [h('p', {}, T.records.wipeSure), h('p', { class: 'soft' }, T.records.wipeNote), part('row', button(signed('keep', T.records.save), saveFile, 'plaque'))],
    end: [button(signed('back', T.close), () => open(null), 'plaque away'), button(signed('restart', T.records.wipeAll), () => { app.play?.stop(); app.play = null; wipe(); location.reload(); }, 'red')],
  }),
  replace: () => ({
    title: T.records.load,
    body: [h('p', {}, T.records.sure)],
    end: [button(signed('back', T.close), () => open(null), 'plaque away'), button(signed('take', T.records.replace), () => { Progress.restore(app.unpacked); location.reload(); }, 'red')],
  }),
};
