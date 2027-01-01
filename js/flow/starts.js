// flow/starts.js
// Every way a game begins: a new one, one of the day, at the fair, in the
// evening, sent by somebody, as a lesson or once more with the same cards.

import { getSettings, save } from '../settings.js';
import { KINDS } from '../kinds.js';
import * as Progress from '../progress.js';
import { gameOf } from '../daily.js';
import { gamesOf } from '../evening.js';
import { again } from '../hindsight.js';
import { rulesAt } from '../hosts.js';
import { LESSONS } from '../lesson.js';
import { encode } from '../sent.js';
import { app } from '../app.js';
import { go, render } from '../view.js';
import { optionsNow } from './choices.js';
import { atStall, eveningNow, fairNow, hostAt, partyNow } from './parties.js';
import { atDaily, choose, DAILY, EVENING, FAIR, loadGame, ORDER, placeOf, seat, SENT } from './saved.js';
import { startTable } from './table.js';

// Whose rules it's played by, if they're somebody's own.
const homeOf = (id, guest) => (Object.keys(rulesAt(guest, id)).length ? guest : null);
function begin(id, guest, options, slot, more = {}) {
  const { Rules, seats } = KINDS[id];
  const seed = Math.floor(Math.random() * 2 ** 32);
  app.game = { people: seat(seats(options), guest), guest, level: getSettings().level, slot, seed, cuts: [], state: Rules.create(options, seed), ...more };
  save(slot, app.game);
  startTable();
}

// A game somebody sent, with what was done to the pack before each round. It
// has a place of its own, so whatever else is going on isn't lost.
export function playSent() {
  const { id, level, people, options, seed } = app.sent;
  app.chosen = id;
  const saved = loadGame(id, SENT);
  const same = saved?.sent && encode(saved.sent) === encode(app.sent);
  app.game = same ? saved : { people, guest: people[2] ?? people[1], level, slot: SENT, sent: app.sent, state: KINDS[id].Rules.create(options, seed) };
  save(SENT, app.game);
  startTable();
}

// The same round again, with the same cards. It counts for nothing, and the
// game waits where it was.
export function tryAgain() {
  app.held ??= app.game;
  const { Rules } = app.play.kind;
  app.game = { ...app.held, slot: null, trial: true, path: undefined, state: again(Rules, app.held.state) };
  app.dialog = null;
  app.under = [];
  startTable();
}
export function backToGame() {
  app.game = app.held;
  app.held = null;
  app.dialog = null;
  app.under = [];
  startTable();
}
// The first round, with badea Vasile across the table. It isn't kept.
export function startLesson(id) {
  app.chosen = id;
  const { people, begin: first } = LESSONS[id];
  app.game = { people, guest: 'vasile', level: 'usor', slot: null, lesson: id, state: first() };
  startTable();
}
export function newGame() {
  const { partner, hosts } = getSettings();
  begin(app.chosen, partner, optionsNow(), placeOf(app.chosen), { home: hosts ? homeOf(app.chosen, partner) : null });
}
// The same people in the same places, by the same rules. They haven't forgotten.
export function revenge() {
  const { id, people, guest, level, options, home } = app.ending.again;
  app.chosen = id;
  begin(id, guest, options, placeOf(id), { people, level, home, revenge: true });
}
export function playDaily(day) {
  const { game: id, guest, others, seed, level } = gameOf(day);
  const { Rules, seats, short } = KINDS[id];
  app.chosen = id;
  const saved = loadGame(id, DAILY);
  if (saved?.daily === day) app.game = saved;
  else {
    const options = { ...Rules.DEFAULTS, ...short };
    app.game = { people: seat(seats(options), guest, others), guest, level, slot: DAILY, daily: day, state: Rules.create(options, seed) };
    save(DAILY, app.game);
  }
  startTable();
}
export function anotherFair() {
  const party = Progress.getFair();
  Progress.noteBest('wedding', party.won);
  save(FAIR, null); // the one left halfway isn't lost, it's only gone
  Progress.setFair(null);
  app.fair = null;
  render(true);
}
function fairGame() {
  const party = app.fair ?? fairNow();
  Progress.setFair(party);
  app.chosen = ORDER[party.at];
  app.game = loadGame(app.chosen, FAIR);
  if (app.game) { startTable(); return; }
  const kind = KINDS[app.chosen];
  const host = hostAt(party, party.at);
  begin(app.chosen, host, atStall(kind, host), FAIR, { home: homeOf(app.chosen, host) });
}
function eveningGame() {
  const party = eveningNow();
  Progress.setEvening(party);
  const { game: id, guest, others, seed, level } = gamesOf(party.week)[party.at];
  app.chosen = id;
  app.game = loadGame(id, EVENING);
  if (app.game?.fixed !== party.week) {
    const { Rules, seats, short } = KINDS[id];
    const options = { ...Rules.DEFAULTS, ...short };
    app.game = { people: seat(seats(options), guest, others), guest, level, slot: EVENING, fixed: party.week, state: Rules.create(options, seed) };
    save(EVENING, app.game);
  }
  startTable();
}
export const SIT_DOWN = { targ: fairGame, sezatoare: eveningGame };
// Back among the drawers, where a game at the fair isn't one of them.
export function leaveTable(to) {
  app.play?.stop();
  app.play = null;
  if (app.held) { app.game = app.held; app.held = null; }
  if (app.game?.lesson && to === 'setup') choose(app.game.lesson);
  else if (partyNow() || atDaily() || app.game?.lesson || app.game?.sent) choose(getSettings().last in KINDS ? getSettings().last : 'cruce');
  go(to);
}
