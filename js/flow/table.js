// flow/table.js
// Sits everybody down and listens to what happens at the table.

import { T } from '../text.js';
import { getOptions, getSettings, save, saveSettings } from '../settings.js';
import { KINDS } from '../kinds.js';
import * as Progress from '../progress.js';
import { portrait } from '../speech.js';
import { signsHelp, startPlay } from '../play.js';
import { follow } from '../path.js';
import * as Lexicon from '../lexicon.js';
import { playSound } from '../audio.js';
import * as Raboj from '../raboj.js';
import { notice } from '../ui/notice.js';
import { dayBefore } from '../daily.js';
import { remembered, spoken } from '../tongue.js';
import { differing } from '../hosts.js';
import * as Habits from '../habits.js';
import { app } from '../app.js';
import { go, open, pause } from '../view.js';
import { notched, say } from '../tell.js';
import { finish } from './finish.js';
import { explained, today } from './saved.js';
import { cutsOf } from './sending.js';
import { think } from './thinking.js';
import { wear } from '../ui/dress.js';
import { preload } from '../ui/arrive.js';

// Somebody who's playing against you, and hasn't since another day.
function remembers() {
  const { people } = app.game;
  const known = people.map((id, i) => ({ id, seat: i, old: id && !(people.length === 4 && !KINDS[app.chosen].solo && i === 2) && Progress.lastWith(id) })).filter(({ old }) => old && (app.game.revenge || old.day !== today()));
  if (!known.length || (!app.game.revenge && Math.random() < 0.15)) return null;
  const { id, seat: at, old } = known.find((k) => k.id === app.game.guest) ?? known[0];
  const { batut, pierdut, serie } = remembered(id);
  const when = old.day === today() ? T.when.now : old.day === dayBefore(today()) ? T.when.yesterday : T.when.before;
  const line = old.won ? (old.row >= 3 ? serie(old.row) : batut(when)) : pierdut(when);
  return { seat: at, line, face: old.won ? 'banuitor' : 'siret' };
}

// One rule in a few words: "La iber: nu".
export const inWords = (id, options) => (name) => { const { label, values } = T.games[id].rules[name]; const value = String(values[options[name] ?? KINDS[id].Rules.DEFAULTS[name]]); return name === 'target' ? `${label} ${value.split(',')[0]}` : `${label.split(':')[0]}: ${value}`; };
// Said as a game begins, once: only if it isn't the way they play it themselves,
// unless they asked for it always, or never.
function tellRules() {
  const { rules } = getSettings();
  if (rules === 'deloc' || app.game.told || app.game.lesson || app.game.trial) return;
  app.game.told = true;
  const kind = KINDS[app.chosen];
  const { options } = app.game.state;
  const other = differing(kind, options, rules === 'mereu' ? {} : getOptions(app.chosen));
  if (rules !== 'mereu' && !other.length) return;
  const inside = inWords(app.chosen, options);
  notice({ picture: 'images/setari/casa.webp', title: rules === 'mereu' ? T.house.title : T.house.differs, text: [...(kind.main.includes('target') ? [inside('target')] : []), ...(other.length ? other.map(inside) : [T.setup.asUsual.replace(/\.$/, '')])].join('. ') + '.',
    ms: 6500, here: true, say, onclick: () => open('rules') });
}

// Said once, when the first cards are in the hand and they're small. A tap is a
// yes. It lets a first look at the cards, and whatever else is explained, go first.
let asking = null;
function askSigns() {
  const wanted = () => getSettings().hints && signsHelp() && !getSettings().seen.includes('signs') && !KINDS[app.game?.state.game]?.faceless && ['bid', 'play'].includes(app.game?.state.phase) && app.game.state.turn === 0 && app.game.state.cut !== null;
  clearTimeout(asking);
  if (wanted()) asking = setTimeout(() => { if (app.dialog) askSigns(); else if (wanted() && app.play && app.screen === 'play') askNow(); }, 1500);
}
function askNow() {
  saveSettings({ seen: [...getSettings().seen, 'signs'] });
  notice({ picture: 'images/setari/semne.webp', title: T.setting.signsAsk, text: T.setting.signsTip, ms: 9000, here: true, say, onclick: () => { saveSettings({ signs: true }); app.play?.redraw(); },
    missed: () => { saveSettings({ seen: getSettings().seen.filter((id) => id !== 'signs') }); askSigns(); } }); // asked again later
}

export function startTable() {
  wear();
  app.play?.stop();
  app.mood = null;
  const { slot } = app.game;
  const { lookBack } = KINDS[app.chosen];
  preload(KINDS[app.chosen].deck, app.game.people.slice(1));
  app.game.alone ??= getSettings().tongue === 'singur'; // until something is explained
  app.play = startPlay(app.game, {
    onChange(state) {
      const settled = state.phase === 'summary' && app.game.state.phase !== 'summary';
      app.game = { ...app.game, cuts: cutsOf(app.game, state), state, path: follow(app.game.path, state) };
      if (settled && lookBack && !app.game.lesson) app.game.hans = [...(app.game.hans ?? []), { deal: state.dealNo, loss: 0, ...lookBack(state) }];
      if (app.game.lesson || app.game.trial) return;
      askSigns();
      if (!app.game.daily || app.game.daily === today()) notched(Raboj.carve(...Raboj.earnedNow(state)));
      save(slot, state.phase === 'over' ? null : app.game);
    },
    onPause: pause,
    onHint(id) { app.hint = id; open('hint'); },
    onLast() { open('last'); },
    onRules() { open('rules'); },
    onEaten(what) { if (['cozonac', 'oua'].includes(what)) notched(Raboj.carve('sarbatori')); },
    onDrunk(ids) { notched(Raboj.toasted(ids)); },
    onStolen() { notched(Raboj.carve('furt')); },
    onFeast(id) { notice({ picture: `images/calendar/${id}.webp`, title: T.calendar.feasts[id][0], text: T.calendar.feasts[id][2], ms: 7000, reply: true, say }); },
    onSaid(id, line) { if (Lexicon.hear(id, spoken(id, line).text) && Lexicon.countHeard() >= Lexicon.MANY) notched(Raboj.carve('vorbe')); },
    onMeant: explained,
    onAdvice(id, line) { notice({ picture: portrait(id), face: true, title: T.chibit.title(T.people[id].name), text: line, reply: true, say }); },
    remembers,
    path: () => app.game.path?.points,
    // Seen often enough: somebody who promises more than they make.
    knowsYou: () => { const { bids } = Habits.habits(); return bids && bids.n >= 8 && bids.verdict === 'mult' ? { tooMuch: true } : null; },
    onRound(state) {
      const [us, ...others] = state.summary.change;
      const them = Math.max(...others);
      playSound(us === them ? 'chalk' : us > them ? 'good' : 'bad');
      if (app.game.lesson) { app.mood = { deal: state.dealNo, id: 'vasile', face: 'vesel', line: T.lesson.of[app.game.lesson].end }; open('round'); return; }
      if (!app.mood || app.mood.deal !== state.dealNo) app.mood = { deal: state.dealNo, ...app.play.afterRound() };
      noteRound(state);
      open('round');
    },
    onTaught() { open('taught'); },
    onEnd: finish,
    say,
  });
  go('play');
  // Nobody deals before the cards are here.
  const table = app.play;
  app.arrived.then(() => { if (app.play === table) { table.begin(); tellRules(); } });
}

function noteRound(state) {
  if (app.game.trial) return;
  // The dialog may be opened again, after a pause or a reload.
  if (app.game.noted === state.dealNo) return;
  app.game = { ...app.game, noted: state.dealNo };
  if (app.game.slot) save(app.game.slot, app.game);
  const bid = KINDS[state.game].bidOf?.(state);
  if (bid) {
    Habits.noteBid(bid, today());
    if (!app.game.sent) notched(Raboj.keptWord(bid.kept));
    if (bid.kept) Progress.noteBest('bid', bid.bid);
  }
  // Hans has a look at it in any case, once the result has been read.
  setTimeout(() => think(state, true), 1200);
}
