// flow/finish.js
// What a finished game leaves behind: records, notches, a place at the fair,
// and the page that tells it.

import { T } from '../text.js';
import { addRecord, getRecord, getSettings, saveSettings } from '../settings.js';
import { KINDS } from '../kinds.js';
import { LEVELS } from '../ai/characters.js';
import * as Progress from '../progress.js';
import { createSpeech, faceFor, portrait } from '../speech.js';
import { LEAST, taleOf, turnOf } from '../path.js';
import { playSound, TUNES } from '../audio.js';
import * as Raboj from '../raboj.js';
import { notice } from '../ui/notice.js';
import { dayBefore, finishDay, NO_DAYS, streakOn } from '../daily.js';
import { hasTongue } from '../tongue.js';
import * as Habits from '../habits.js';
import { dareOf, isMet } from '../challenge.js';
import { weekOf } from '../evening.js';
import { roleOf } from '../hans.js';
import { app } from '../app.js';
import { go, render } from '../view.js';
import { say } from '../tell.js';
import { remindToSave } from './files.js';
import { PARTIES, partyNow, PRIZE } from './parties.js';
import { choose, ORDER, today } from './saved.js';
import { codeOf } from './sending.js';
import { think } from './thinking.js';
import { shortName } from '../ui/parts.js';

const talk = createSpeech();
function noteDaily({ people, daily, state }, won, own) {
  const { score } = state;
  const how = own ? T.daily.corn(score[0]) : T.daily.score(score[0], score[1]);
  const text = `${won ? T.daily.won : T.daily.lost} ${people.length === 3 && !KINDS[state.game].solo ? '' : how}`.trim();
  const days = Progress.getDays() ?? NO_DAYS;
  // Only the first one counts, and only on its day.
  if (days.result?.day === daily || (daily !== today() && daily !== dayBefore(today()))) return days;
  const after = { ...finishDay(days, daily, today()), result: { day: daily, won, text } };
  Progress.setDays(after);
  return after;
}

export function finish() {
  const { state, level, people, hans, alone } = app.game;
  const ending = { points: app.game.path?.points ?? [], home: app.game.home };
  const { winner, score } = state;
  const { kind, sides, names } = app.play;
  const won = kind.won ? kind.won(state) : winner === 0;
  const party = partyNow();
  const dare = dareOf(weekOf(today()));
  const met = !app.game.sent && !Progress.getDares().includes(dare.week) && isMet(dare, { won, level, state, people });
  if (met) Progress.noteDare(dare.week);
  const own = kind.solo || people.length === 3; // everybody for themselves
  const guest = app.game.guest ?? people[2] ?? people[1];
  // One that was sent may have been seen before, so it's only for fun.
  const counts = !app.game.sent;
  if (counts) {
    addRecord(app.chosen, level, won);
    Habits.noteGame(app.chosen, won, today());
    Progress.noteResult(won);
  }
  if (counts && people.length === 4 && !kind.solo) Habits.noteMate(people[2], won);
  if (counts) Object.entries(kind.records?.(state) ?? {}).forEach(([name, value]) => Progress.noteBest(name, value));
  // Who remembers it: those who played against you, if they won or you did.
  people.forEach((id, i) => {
    if (!counts || !id || (people.length === 4 && !kind.solo && i === 2)) return;
    if (won || kind.Rules.teamOf(i, people.length) === winner) Progress.noteMeeting(id, won, today());
  });
  const days = app.game.daily ? noteDaily(app.game, won, own) : null;
  const bear = won && level === 'greu' && people.includes('aron') && Math.random() < 1 / 3;
  const earned = won && counts && !party && Progress.addWin(guest) ? guest : null;
  const two = people.length === 2;
  const glad = (seatNo) => (kind.glad ? kind.glad(state, seatNo) : kind.Rules.teamOf(seatNo, people.length) === winner);
  let title = won ? T.end.won(!two && !own) : T.end.lost(two || own ? names[winner] : null);
  if (kind.title && !(won && kind.won && state.loser === 0)) title = kind.title(state, names);
  app.shared = null;
  app.ending = {
    game: state.game,
    hans: kind.told ? { lies: kind.told(state), names: names.map((name, i) => (i ? shortName(name) : name)) } : { match: state.seed, rounds: hans ?? [] },
    // He was at the table himself, and says so first. Which way is settled once.
    sat: ((at) => (at > 0 ? { role: roleOf({ mate: !own && people.length === 4 && at === 2, won, his: glad(at) }), n: state.seed % 2 } : null))(people.indexOf('hans')),
    code: !party && !app.game.daily ? codeOf(app.game) : null,
    path: app.game.path?.points.length >= LEAST ? { points: app.game.path.points, names: (own ? names : sides).map(shortName), game: state.game, target: state.options.target, turn: turnOf(app.game.path.points, winner), tale: kind.staked ? null : taleOf(app.game.path.points, won), team: !own && people.length === 4, fresh: true } : null,
    // The same people and the same rules, once more.
    again: !party && !app.game.daily && !app.game.sent ? { id: app.chosen, people, guest, level, options: state.options, home: app.game.home } : null,
    dare: met ? dare : null,
    won, level, earned, title, party, bear, daily: app.game.daily ?? null, sides: own ? null : sides, score,
    standing: own ? names.map((name, i) => ({ name, value: kind.purse({ ...state, score }, i), points: score[i] })).sort((a, b) => (kind.live ? a.points - b.points : b.points - a.points)) : null,
    corn: !!kind.corn, count: !kind.corn && !kind.live, letters: !!kind.live,
    lines: people.slice(1).map((id, i) => {
      const moment = glad(i + 1) ? 'castiga' : 'pierde';
      return { id, glad: glad(i + 1), face: faceFor(moment), line: talk(id, moment, getSettings().chatter) };
    }),
  };
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const loudest = people.findIndex((id, i) => id && glad(i));
  if (getSettings().chatter === 'tace') app.ending.cry = null;
  else if (won) {
    const first = any(T.strigaturi.mine);
    app.ending.cry = { choice: [first, any(T.strigaturi.mine.filter((text) => text !== first))], text: null };
  } else if (loudest > 0) app.ending.cry = { id: people[loudest], text: any(T.strigaturi.theirs[people[loudest]]) };
  // He may not have got to the last round yet.
  if (!kind.solo && !app.ending.hans.rounds.some(({ deal }) => deal === state.dealNo)) app.ending.hans.waits = think(state, true);
  app.play.nextDeal(); // marks it as over
  app.play.stop();
  app.play = null;
  app.mood = null;
  // Won, it's rounded off by whoever was asked to the table, on what they play.
  playSound(won ? `gata-${TUNES[guest]}` : 'bad');
  if (party) {
    const { get, set, order } = PARTIES[party];
    const now = get();
    const next = { ...now, at: now.at + 1, won: now.won + (won ? 1 : 0), ...(party === 'targ' && { took: [...Array.from({ length: now.at }, (_, i) => now.took?.[i] ?? null), won] }) };
    const over = next.at >= order().length;
    // Only the first time in a week counts.
    if (over && party === 'sezatoare' && next.first?.week !== next.week) next.first = { week: next.week, won: next.won };
    set(next);
    if (over && party === 'targ') {
      if (next.won >= PRIZE && !(Progress.getBest().wedding >= PRIZE)) app.ending.prize = 'first';
      Progress.noteBest('wedding', next.won);
      if (!Progress.eveningOpen() || !Progress.getEvening()) { Progress.setEvening(Progress.getEvening()); app.ending.opened = true; }
    }
    choose(getSettings().last);
  } else app.game = null;
  const feast = party === 'targ' && Progress.getFair();
  const fresh = !counts ? [] : [...Raboj.carve(...Raboj.earnedBy({ state, level, won, best: Progress.getBest(), games: ORDER, daily: days ? streakOn(days, today()) : 0, party: feast ? feast.won : 0, points: ending.points, hour: new Date().getHours() }), ...(bear ? ['urs'] : []), ...(app.ending.hans.rounds && !app.ending.hans.waits && Raboj.spotless(app.ending.hans.rounds) ? ['curat'] : []), ...(Raboj.understood({ won, alone, chatter: getSettings().chatter, foreign: app.ending.lines.some(({ id }) => hasTongue(id)) }) ? ['talmaci'] : [])), ...(won && ending.home ? Raboj.wonAt(ending.home) : [])];
  if (fresh.length) { Object.assign(app.ending, { notches: fresh, cutting: true }); playSound('cutit', 1.5); }
  if (earned) app.spread = earned; // it's coloured the next time the map is looked at
  go('end');
  if (fresh.length) say(`${T.raboj.fresh}: ${fresh.map((id) => T.raboj.notches[id]).join('. ')}`);
  remindToSave();
  // Said once, after the first game with one of them. A tap is a yes, and the
  // lines on this page are at once in the other language.
  const other = app.ending.lines.map(({ id }) => id).find(hasTongue);
  if (other && getSettings().hints && getSettings().tongue === 'vorba' && getSettings().chatter !== 'tace' && !getSettings().seen.includes('tongue')) {
    saveSettings({ seen: [...getSettings().seen, 'tongue'] });
    notice({ picture: portrait(other, 'vesel'), face: true, title: T.native.ask[other] ?? T.native.ask.aron, text: T.native.tip, ms: 8000, say, onclick: () => {
      saveSettings({ tongue: 'toata' });
      if (app.screen === 'end' && !app.dialog) render();
      notice({ picture: portrait(other, 'vesel'), face: true, title: T.native.on, text: T.native.where, reply: true, say });
    } });
    return;
  }
  // Said once, to whoever has played a little and may not have looked for it.
  const { throws, hints, seen: tips } = getSettings();
  if (!throws && hints && !tips.includes('throws') && ORDER.reduce((sum, id) => sum + Object.keys(LEVELS).reduce((n, one) => n + getRecord(id, one).played, 0), 0) >= 3) {
    saveSettings({ seen: [...tips, 'throws'] });
    notice({ picture: 'images/maini/ultima.webp', title: T.setting.throws, text: T.setting.throwsTip, ms: 7000, say, onclick: () => { saveSettings({ throws: true }); playSound('slam'); } });
  }
}
