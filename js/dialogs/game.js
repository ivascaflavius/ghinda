// dialogs/game.js
// What goes with the game on the table, or with one that is offered.

import { T } from '../text.js';
import { getOptions, getSettings, saveSettings } from '../settings.js';
import { KINDS } from '../kinds.js';
import { button, h, part, signed } from '../dom.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import { hasKeys } from '../keys.js';
import { updateSound } from '../audio.js';
import { gameOf, NO_DAYS, streakOn } from '../daily.js';
import { dareOf } from '../challenge.js';
import { weekOf } from '../evening.js';
import { differing } from '../hosts.js';
import { app } from '../app.js';
import { go, open, over, render } from '../view.js';
import { openHelp } from './help.js';
import { eveningNow, PARTIES, partyNow } from '../flow/parties.js';
import { choose, atDaily, atEvening, atFair, seat, today } from '../flow/saved.js';
import { codeOf, sendDaily, sendGame } from '../flow/sending.js';
import { leaveTable, playDaily, playSent } from '../flow/starts.js';
import { acorn, RULE_SIGNS, signOf } from '../ui/parts.js';

// One a week, the same for everybody.
function weekly() {
  const dare = dareOf(weekOf(today()));
  const met = Progress.getDares().includes(dare.week);
  const all = Progress.getDares().length;
  return part('weekly', h('h3', {}, T.dare.title), part('quote', h('img', { src: portrait(dare.host, met ? 'vesel' : 'siret'), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[dare.host].name), h('span', {}, T.dare.what[dare.id](T.people[dare.host].name)))),
    h('p', { class: 'soft' }, met ? T.dare.met : T.dare.note, all > 0 && ` ${T.dare.count(all)}`),
    button([h('img', { class: 'sign-of', src: `images/icons/provocare${met ? '-gata' : ''}.webp`, alt: '', draggable: 'false' }), met ? T.dare.again : T.dare.go], () => { saveSettings({ partner: dare.host }); choose(dare.game); go('setup'); }, 'plaque'));
}
const sound = () => acorn(getSettings().muted ? 'fara' : 'efecte', T.audible, !getSettings().muted, (on) => { saveSettings({ muted: !on }); updateSound(); render(); });

export default {
  // What's played by at this table. Only to be read: they don't change halfway.
  rules: () => {
    const kind = KINDS[app.chosen];
    const { options } = app.game.state;
    // Next to how they play it themselves, or at a table of their own, to how it usually is.
    const mine = differing(kind, options, getOptions(app.chosen));
    const other = mine.length ? mine : differing(kind, options, {});
    const home = getSettings().hosts && kind.house.length > 0 && !atDaily() && !partyNow() && !app.game.sent && !app.game.lesson;
    const row = (name) => {
      const { label, note, values } = T.games[app.chosen].rules[name];
      return h('li', { class: other.includes(name) ? 'other' : null }, signOf(RULE_SIGNS[name]),
        h('div', {}, h('p', {}, h('span', {}, label), h('b', {}, values[options[name] ?? kind.Rules.DEFAULTS[name]])),
          other.includes(name) && h('em', {}, mine.length ? T.house.other : T.house.unusual), note && h('small', {}, note)));
    };
    return {
      title: T.house.title,
      body: [
        h('p', { class: 'label' }, atFair() ? `${T.fair.title}: ${T.people[app.game.guest].name}` : home ? T.setup.at(T.people[app.game.guest].name) : T.games[app.chosen].name),
        h('ul', { class: 'house-rules' }, [...kind.main.filter((name) => name !== 'players'), ...other, ...kind.house.filter((name) => !other.includes(name))].map(row)),
        !kind.house.length && h('p', { class: 'soft' }, T.setup.asUsual),
        part('row', button(signed('carte', T.help), () => openHelp(app.chosen), 'plaque')),
      ],
      end: button(signed('back', T.close), () => open(null), 'plaque away'),
    };
  },
  pause: () => ({
    title: T.paused,
    body: [
      button(signed('carte', T.help), () => openHelp(app.chosen), 'plaque'), button([signOf('casa'), T.house.title], () => over('rules'), 'plaque'), button(signed('cheie', T.settings), () => over('settings'), 'plaque'), hasKeys() && button([signOf('atingere'), T.keys.title], () => over('keys'), 'plaque'), sound(),
      !partyNow() && !atDaily() && !app.game.lesson && codeOf(app.game) && button([signOf('vorba'), T.sent.send], () => sendGame(codeOf(app.game), T.games[app.chosen].name), 'plaque'),
      app.shared && h('p', { class: 'sent', role: 'status' }, app.shared),
      h('p', { class: 'soft' }, app.game.trial ? T.round.trial : app.game.sent ? T.sent.stay : T.leaveNote, ' ', partyNow() && PARTIES[partyNow()].words.game(PARTIES[partyNow()].get().at + 1), atDaily() && T.daily.title),
    ],
    end: [button(signed('usa', T.leave), () => leaveTable(atFair() ? 'map' : atEvening() ? 'cover' : atDaily() || app.game.sent ? 'cover' : 'chest'), 'plaque'), button(signed('play', T.resume), () => open(null), 'red')],
  }),
  daily: () => {
    const { game: id, guest, others } = gameOf(app.dailyDay);
    const kind = KINDS[id];
    const people = seat(kind.seats({ ...kind.Rules.DEFAULTS, ...kind.short }), guest, others).filter(Boolean);
    const days = Progress.getDays() ?? NO_DAYS;
    const done = days.result?.day === app.dailyDay ? days.result : null;
    const old = app.dailyDay !== today();
    const streak = streakOn(days, today());
    return {
      title: old ? T.daily.of(app.dailyDay) : T.daily.title,
      body: [
        part('today', part('calendar', h('img', { src: 'images/things/calendar.webp', alt: '', width: 170, height: 260 }), h('b', {}, String(Number(app.dailyDay.slice(8)))), h('small', {}, T.daily.month(app.dailyDay))),
          h('div', {}, h('p', { class: 'what' }, T.games[id].name), part('faces', people.map((who) => h('img', { src: portrait(who), alt: '', width: 300, height: 300 }))))),
        h('p', {}, T.daily.with(people.map((who) => T.people[who].name))),
        done && !old && h('p', { class: 'label' }, T.daily.result(done.text)),
        streak > 1 && h('p', { class: 'soft' }, T.daily.streak(streak)),
        h('p', { class: 'soft' }, T.daily.note, ' ', old ? T.daily.old : !done && T.daily.once),
        app.shared && h('p', { class: 'sent', role: 'status' }, app.shared),
        !old && weekly(),
        !old && Progress.eveningOpen() && part('weekly', h('h3', {}, T.evening.title), h('p', {}, T.evening.text), eveningNow().first?.week === weekOf(today()) && h('p', { class: 'soft' }, T.evening.best(eveningNow().first.won)),
          button([signOf('casa'), ((at) => (at ? T.map.eveningOn(at + 1) : T.map.evening))(eveningNow().at)], () => go('sezatoare'), 'plaque')),
      ],
      end: [
        button(signed('back', T.close), () => open(null), 'plaque away'),
        done && button(signed('send', T.daily.share), sendDaily, 'plaque'),
        button(signed('play', done ? T.daily.again : T.daily.play), () => playDaily(app.dailyDay), 'red'),
      ],
    };
  },
  // Somebody else's game, before sitting down to it.
  given: () => {
    const kind = KINDS[app.sent.id];
    const { rules, name } = T.games[app.sent.id];
    const others = app.sent.people.filter(Boolean);
    return {
      title: name,
      body: [
        part('faces', others.map((who) => h('img', { src: portrait(who), alt: '', width: 300, height: 300 }))),
        h('p', {}, T.daily.with(others.map((who) => T.people[who].name))),
        h('p', { class: 'label' }, [T.setup.levels[app.sent.level], ...[...kind.main, ...kind.house].filter((rule) => rule !== 'players' && (kind.main.includes(rule) || app.sent.options[rule] !== kind.Rules.DEFAULTS[rule])).map((rule) => (app.sent.options[rule] === true ? rules[rule].label : `${rules[rule].label}: ${rules[rule].values[app.sent.options[rule]]}`))].join(' · ')),
        h('p', { class: 'soft' }, T.sent.note),
      ],
      end: [button(signed('back', T.close), () => open(null), 'plaque away'), button(signed('play', T.daily.play), playSent, 'red')],
    };
  },
};
