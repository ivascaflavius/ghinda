// main.js
// Screens and dialogs. A game itself runs in play.js, the words are in text.js.

import { APP_MONTH, APP_VERSION } from './version.js';
import { T, language } from './text.js';
import { CHANGES } from './text/changes.js';
import { everything, addRecord, gamesPlayed, getOptions, getRecord, getSettings, load, save, saveOptions, saveSettings, showsPoints, wipe } from './settings.js';
import { DRAWERS, KINDS } from './kinds.js';
import { IDS, LEVELS } from './ai/characters.js';
import { backImage, button, cardBack, cardFace, corn, h, link, minus, prop, signed, stands, suitImage } from './dom.js';
import * as Progress from './progress.js';
import { portrait, createSpeech, faceFor } from './speech.js';
import { startPlay, signsHelp, signsOn, tapsNow } from './play.js';
import { preload, warm } from './ui/table.js';
import { backAction, backWatcher, createNavigation } from './navigation.js';
import { hasKeys, startKeys } from './keys.js';
import { canGoFull, isFull, setFull, startFullscreen } from './whole.js';
import { keepAwake, preventAccidents, watchTouches } from './phone.js';
import { LEAST, follow, taleOf, turnOf } from './path.js';
import { retell } from './review.js';
import { createSlate } from './ui/slate.js';
import * as Lexicon from './lexicon.js';
import { regionMap } from './ui/region.js';
import { canFeel, feel, feels, fetchFirstSounds, playSound, programOf, setMusic, startAudio, updateSound } from './audio.js';
import * as Updates from './updates.js';
import { boot, fetchedSoFar } from './boot.js';
import * as Dev from './dev.js';
import * as Raboj from './raboj.js';
import { createRoom } from './ui/room.js';
import { still } from './ui/motion.js';
import { watchPresses } from './ui/press.js';
import { hushHere, notice } from './ui/notice.js';
import { dayBefore, dayOf, finishDay, gameOf, isDay, NO_DAYS, streakOn } from './daily.js';
import { FEASTS, feastOf, seasonOf } from './holidays.js';
import { applyLight, setLight } from './lamp.js';
import { lightOf } from './light.js';
import { lookOutside } from './ui/outside.js';
import { share } from './share.js';
import { GAMES, gamesOf, weekOf } from './evening.js';
import { hasTongue, remembered, spoken } from './tongue.js';
import { hangRopes } from './ui/rope.js';
import { differing, houseAt, rulesAt } from './hosts.js';
import { SLIPS, again, choices as ownCards, slipOf, turningPoint } from './hindsight.js';
import * as Habits from './habits.js';
import { roleOf, sumUp, toldOfLies, turnedAt21 } from './hans.js';
import { IN_ORDER, SCENES, cutAt, shuffled, usesOf } from './pachet.js';
import { fly, gather, viewer } from './ui/pack.js';
import { isFrench, nameIn, pictureOf, redress, signImage, wearWords } from './franceze.js';
import { LESSONS } from './lesson.js';
import { DEALT_AGAIN, decode, encode } from './sent.js';
import { LOCKS } from './data/locks.js';
import { createBoard, goalOf } from './ui/lockboard.js';
import { pointsOf, rankOf } from './deck.js';
import { LEVEL } from './games/cruce.js';

const PROFILE = 'https://github.com/ivascaflavius';
const REPOSITORY = `${PROFILE}/ghinda`;

let screen = 'cover'; // cover | origin | looks | chest | setup | play | end | map | targ | sezatoare | locks
let toured = 'toate'; // what's shown in Locuri și oameni: a place, all of them, or the year
let group = 'oameni'; // of the words in the lexicon
let dialog = null; // pause | settings | help | about | note | install | tabs | hint | round | visit | records | replace | wipe | last | daily | lexicon | review | lesson | taught | story | locklist | given | news
let under = []; // dialogs waiting beneath the one that's open
let shown = null; // the dialog on screen, which only slides in once
let seen = null; // the screen that was drawn last
let opener = null; // what to give the focus back to when the dialogs close
let chosen = Object.hasOwn(KINDS, getSettings().last) ? getSettings().last : 'cruce'; // the drawer that's open
let game = loadGame(chosen);
let play = null; // the running table
let hint = null;
let ending = null;
let learning = 'cruce'; // the game that badea Vasile teaches
let leaf = 'records'; // of the results: records | tally | habits
let atlas = 'map'; // of the map: map | region | lexicon
let held = null; // the game that's waiting while a round of it is tried once more
let sent = null; // a game somebody sent, as decode() gives it
let visited = null; // the place that's being looked at on the map
let unpacked = null; // a file waiting for a yes
let problem = null;
let mood = null; // what somebody says about the round
const talk = createSpeech();
const FAIR = 'game.nunta.v1'; // from when it was a wedding
const EVENING = 'game.sezatoare.v1';
const DAILY = 'game.zi.v1';
const SENT = 'game.trimis.v1';
let room = null; // the things around the chest
let dailyDay = null; // whose game of the day is being looked at
let shared = null; // what came of sending a result
let tab = 'masa'; // of the settings
const ORDER = Object.keys(KINDS); // of the stalls at the fair, one game at each

function placeOf(id) { return id === 'cruce' ? 'game.v1' : `game.${id}.v1`; }

function loadGame(id, from = placeOf(id)) {
  const saved = load(from);
  const kind = KINDS[id];
  const fine = saved?.state?.game === id && saved.people?.length === kind.seats(saved.state.options) && saved.state.hands?.length === saved.people.length
    && saved.people.slice(1).every((who) => IDS.includes(who)) && Object.hasOwn(LEVELS, saved.level);
  return fine && saved.state.phase !== 'over' ? { ...saved, slot: from } : null;
}

function choose(id) {
  chosen = id;
  choosing = false;
  saveSettings({ last: id });
  game = loadGame(id);
}

const mixed = (list) => [...list].sort(() => Math.random() - 0.5);
// guest: whoever was asked to the table. In teams they sit across from the player.
function seat(count, guest, others = mixed(IDS.filter((id) => id !== guest))) {
  const [a, b] = others;
  return { 2: [null, guest], 3: [null, guest, a], 4: [null, a, guest, b] }[count];
}
function begin(id, guest, options, slot) {
  const { Rules, seats } = KINDS[id];
  const seed = Math.floor(Math.random() * 2 ** 32);
  game = { people: seat(seats(options), guest), guest, level: getSettings().level, slot, seed, cuts: [], state: Rules.create(options, seed) };
  save(slot, game);
  startTable();
}

// A game somebody sent, with what was done to the pack before each round. It
// has a place of its own, so whatever else is going on isn't lost.
function playSent() {
  const { id, level, people, options, seed } = sent;
  chosen = id;
  const saved = loadGame(id, SENT);
  const same = saved?.sent && encode(saved.sent) === encode(sent);
  game = same ? saved : { people, guest: people[2] ?? people[1], level, slot: SENT, sent, state: KINDS[id].Rules.create(options, seed) };
  save(SENT, game);
  startTable();
}
// What was done to the pack so far, round by round.
function cutsOf({ cuts, state: before }, state) {
  if (!cuts || state.cut === null) return cuts;
  const next = [...cuts];
  if (state.seed !== before.seed) next[state.dealNo] = DEALT_AGAIN;
  else if (before.cut === null || next[state.dealNo] === undefined) next[state.dealNo] = state.cut;
  return next;
}
const codeOf = ({ sent: from, cuts, seed, level, people, state }) => (from ? encode(from) : cuts && encode({ id: state.game, level, seed, people, options: state.options, cuts: Array.from(cuts, (cut) => cut ?? 0) }));
async function sendGame(code, name) {
  const url = `${location.origin}${location.pathname}?joc=${code}`;
  const text = T.sent.message(name);
  const how = await share({ title: T.title, text, url });
  shared = how === 'copied' ? T.daily.copied : how === 'failed' ? `${text} ${url}` : null;
  render();
}

// The same round again, with the same cards. It counts for nothing, and the
// game waits where it was.
function tryAgain() {
  held ??= game;
  const { Rules } = play.kind;
  game = { ...held, slot: null, trial: true, path: undefined, state: again(Rules, held.state) };
  dialog = null;
  under = [];
  startTable();
}
function backToGame() {
  game = held;
  held = null;
  dialog = null;
  under = [];
  startTable();
}
// The first round, with badea Vasile across the table. It isn't kept.
function startLesson(id) {
  chosen = id;
  const { people, begin: first } = LESSONS[id];
  game = { people, guest: 'vasile', level: 'usor', slot: null, lesson: id, state: first() };
  startTable();
}
function newGame() {
  begin(chosen, getSettings().partner, optionsNow(), placeOf(chosen));
}
// What was last chosen, or at somebody's house, what they play by.
function optionsNow() {
  const kind = KINDS[chosen];
  const { hosts, partner } = getSettings();
  return { ...kind.Rules.DEFAULTS, ...getOptions(chosen), ...(hosts ? houseAt(partner, kind) : {}) };
}

// The game of the day: the same cards and people for everybody.
const today = () => dayOf(new Date());
const atDaily = () => game?.slot === DAILY;
function playDaily(day) {
  const { game: id, guest, others, seed, level } = gameOf(day);
  const { Rules, seats, short } = KINDS[id];
  chosen = id;
  const saved = loadGame(id, DAILY);
  if (saved?.daily === day) game = saved;
  else {
    const options = { ...Rules.DEFAULTS, ...short };
    game = { people: seat(seats(options), guest, others), guest, level, slot: DAILY, daily: day, state: Rules.create(options, seed) };
    save(DAILY, game);
  }
  startTable();
}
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
async function sendDaily() {
  const { result } = Progress.getDays();
  const how = await share({ title: T.title, text: T.daily.message(result.day, T.games[gameOf(result.day).game].name, result.text), url: `${location.origin}${location.pathname}?zi=${result.day}` });
  shared = how === 'copied' ? T.daily.copied : how === 'failed' ? `${T.daily.message(result.day, T.games[gameOf(result.day).game].name, result.text)} ${location.origin}${location.pathname}?zi=${result.day}` : null;
  render();
}

// Cut on the tally stick.
function notched(ids) {
  if (ids.length) notice({ picture: `images/raboj/${ids[0]}.webp`, title: T.raboj.fresh, text: ids.map((id) => T.raboj.notches[id]).join('. '), ms: 4600, say });
}

// Somebody who's playing against you, and hasn't since another day.
function remembers() {
  const { people } = game;
  const known = people.map((id, i) => ({ id, seat: i, old: id && !(people.length === 4 && !KINDS[chosen].solo && i === 2) && Progress.lastWith(id) })).filter(({ old }) => old && old.day !== today());
  if (!known.length || Math.random() < 0.15) return null;
  const { id, seat: at, old } = known.find((k) => k.id === game.guest) ?? known[0];
  const { batut, pierdut, serie } = remembered(id);
  const when = old.day === dayBefore(today()) ? T.when.yesterday : T.when.before;
  const line = old.won ? (old.row >= 3 ? serie(old.row) : batut(when)) : pierdut(when);
  return { seat: at, line, face: old.won ? 'banuitor' : 'siret' };
}

// At the fair: seven stalls with a short game at each. Everybody has one, and
// at the last stands whoever lost to you the most and wants to win it back.
const atFair = () => game?.slot === FAIR;
function fairNow() {
  const party = Progress.getFair();
  if (party && party.at < ORDER.length) return party;
  const guests = mixed(IDS);
  const again = guests.slice(0, -1).reduce((a, b) => (Progress.winsWith(b) > Progress.winsWith(a) ? b : a));
  return { at: 0, won: 0, guests: [...guests, again], took: [] };
}
// Four stalls lost, and the golden acorn is out of reach: there may be another fair.
const beyond = (party) => party.at < ORDER.length && party.at - party.won > ORDER.length - PRIZE;
function anotherFair() {
  const party = Progress.getFair();
  Progress.noteBest('wedding', party.won);
  save(FAIR, null); // the one left halfway isn't lost, it's only gone
  Progress.setFair(null);
  fair = null;
  render(true);
}
const hostAt = (party, i) => party.guests[i % party.guests.length];
// By the host's rules, only shorter.
const atStall = (kind, host) => ({ ...kind.Rules.DEFAULTS, ...rulesAt(host, kind.id), ...kind.short });
function fairGame() {
  const party = fair ?? fairNow();
  Progress.setFair(party);
  chosen = ORDER[party.at];
  game = loadGame(chosen, FAIR);
  if (game) { startTable(); return; }
  const kind = KINDS[chosen];
  const host = hostAt(party, party.at);
  begin(chosen, host, atStall(kind, host), FAIR);
}

// Once a week: three short games, the same for everybody. One that's begun is
// finished, even if a new week has started since.
const atEvening = () => game?.slot === EVENING;
function eveningNow() {
  const saved = Progress.getEvening();
  if (saved?.week && saved.at > 0 && saved.at < GAMES) return saved;
  const week = weekOf(today());
  return saved?.week === week && saved.at < GAMES ? saved : { week, at: 0, won: 0, first: saved?.first ?? null };
}
function eveningGame() {
  const party = eveningNow();
  Progress.setEvening(party);
  const { game: id, guest, others, seed, level } = gamesOf(party.week)[party.at];
  chosen = id;
  game = loadGame(id, EVENING);
  if (game?.fixed !== party.week) {
    const { Rules, seats, short } = KINDS[id];
    const options = { ...Rules.DEFAULTS, ...short };
    game = { people: seat(seats(options), guest, others), guest, level, slot: EVENING, fixed: party.week, state: Rules.create(options, seed) };
    save(EVENING, game);
  }
  startTable();
}

// Drawn before the first game, so that the stalls can be seen.
let fair = null;
// The golden acorn, for four stalls out of seven. With a ribbon, for all.
const PRIZE = 4;
const trophy = (won) => `images/targ/ghinda-aur${won >= ORDER.length ? '-panglica' : ''}.webp`;
// Both are a row of games with a score of their own, on the same screens.
const PARTIES = {
  targ: { words: T.fair, order: () => ORDER, now: () => (fair ??= fairNow()), get: Progress.getFair, set: (value) => { Progress.setFair(value); fair = null; }, play: fairGame, best: () => Progress.getBest().wedding },
  sezatoare: { words: T.evening, order: () => gamesOf(eveningNow().week).map((one) => one.game), now: eveningNow, get: Progress.getEvening, set: Progress.setEvening, play: eveningGame,
    best: () => { const first = Progress.getEvening()?.first; return first?.week === weekOf(today()) ? first.won : null; } },
};
const partyNow = () => (atFair() ? 'targ' : atEvening() ? 'sezatoare' : null);
// Back among the drawers, where a game at the fair isn't one of them.
function leaveTable(to) {
  play?.stop();
  play = null;
  if (held) { game = held; held = null; }
  if (game?.lesson && to === 'setup') choose(game.lesson);
  else if (partyNow() || atDaily() || game?.lesson || game?.sent) choose(getSettings().last in KINDS ? getSettings().last : 'cruce');
  go(to);
}

// One rule in a few words: "La iber: nu".
const inWords = (id, options) => (name) => { const { label, values } = T.games[id].rules[name]; const value = String(values[options[name] ?? KINDS[id].Rules.DEFAULTS[name]]); return name === 'target' ? `${label} ${value.split(',')[0]}` : `${label.split(':')[0]}: ${value}`; };
// Said as a game begins, once: only if it isn't the way they play it themselves,
// unless they asked for it always, or never.
function tellRules() {
  const { rules } = getSettings();
  if (rules === 'deloc' || game.told || game.lesson || game.trial) return;
  game.told = true;
  const kind = KINDS[chosen];
  const { options } = game.state;
  const other = differing(kind, options, rules === 'mereu' ? {} : getOptions(chosen));
  if (rules !== 'mereu' && !other.length) return;
  const inside = inWords(chosen, options);
  notice({ picture: 'images/setari/casa.webp', title: rules === 'mereu' ? T.house.title : T.house.differs, text: [...(kind.main.includes('target') ? [inside('target')] : []), ...(other.length ? other.map(inside) : [T.setup.asUsual.replace(/\.$/, '')])].join('. ') + '.',
    ms: 6500, here: true, say, onclick: () => open('rules') });
}

// Said once, when the first cards are in the hand and they're small. A tap is a
// yes. It lets a first look at the cards, and whatever else is explained, go first.
let asking = null;
function askSigns() {
  const wanted = () => getSettings().hints && signsHelp() && !getSettings().seen.includes('signs') && game?.state.game !== 'minti' && ['bid', 'play'].includes(game?.state.phase) && game.state.turn === 0 && game.state.cut !== null;
  clearTimeout(asking);
  if (wanted()) asking = setTimeout(() => { if (dialog) askSigns(); else if (wanted() && play && screen === 'play') askNow(); }, 1500);
}
function askNow() {
  saveSettings({ seen: [...getSettings().seen, 'signs'] });
  notice({ picture: 'images/setari/semne.webp', title: T.setting.signsAsk, text: T.setting.signsTip, ms: 9000, here: true, say, onclick: () => { saveSettings({ signs: true }); play?.redraw(); },
    missed: () => { saveSettings({ seen: getSettings().seen.filter((id) => id !== 'signs') }); askSigns(); } }); // asked again later
}

// What somebody said was told in the player's own language.
function explained() {
  if (!game?.alone) return;
  game = { ...game, alone: false };
  if (game.slot && loadGame(game.state.game, game.slot)) save(game.slot, game);
}

function startTable() {
  wear();
  play?.stop();
  mood = null;
  const { slot } = game;
  preload(KINDS[chosen].deck, game.people.slice(1));
  game.alone ??= getSettings().tongue === 'singur'; // until something is explained
  play = startPlay(game, {
    onChange(state) {
      const settled = state.phase === 'summary' && game.state.phase !== 'summary';
      game = { ...game, cuts: cutsOf(game, state), state, path: follow(game.path, state) };
      if (settled && state.game === 'douazecisiunu' && !game.lesson) game.hans = [...(game.hans ?? []), { deal: state.dealNo, loss: 0, ...turnedAt21(state) }];
      if (game.lesson || game.trial) return;
      askSigns();
      if (!game.daily || game.daily === today()) notched(Raboj.carve(...Raboj.earnedNow(state)));
      save(slot, state.phase === 'over' ? null : game);
    },
    onPause: pause,
    onHint(id) { hint = id; open('hint'); },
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
    path: () => game.path?.points,
    // Seen often enough: somebody who promises more than they make.
    knowsYou: () => { const { bids } = Habits.habits(); return bids && bids.n >= 8 && bids.verdict === 'mult' ? { tooMuch: true } : null; },
    onRound(state) {
      const [us, ...others] = state.summary.change;
      const them = Math.max(...others);
      playSound(us === them ? 'chalk' : us > them ? 'good' : 'bad');
      if (game.lesson) { mood = { deal: state.dealNo, id: 'vasile', face: 'vesel', line: T.lesson.of[game.lesson].end }; open('round'); return; }
      if (!mood || mood.deal !== state.dealNo) mood = { deal: state.dealNo, ...play.afterRound() };
      noteRound(state);
      open('round');
    },
    onTaught() { open('taught'); },
    onEnd: finish,
    say,
  });
  go('play');
  // Nobody deals before the cards are here.
  const table = play;
  arrived.then(() => { if (play === table) { table.begin(); tellRules(); } });
}

// Whoever was chosen plays first, then the others by turns.
// In the room with the chest there's only the stove, and what's outside.
const tuneNow = () => (screen === 'chest' ? [] : screen !== 'play' ? null : programOf(atFair() ? { hosts: PARTIES.targ.now().guests, at: PARTIES.targ.now().at } : { guest: game.guest, people: game.people, from: getSettings().from }));

function noteRound(state) {
  if (game.trial) return;
  // The dialog may be opened again, after a pause or a reload.
  if (game.noted === state.dealNo) return;
  game = { ...game, noted: state.dealNo };
  if (game.slot) save(game.slot, game);
  if (state.game === 'cruce' && state.bidder === 0) {
    const { bid, summary: { made, kept } } = state;
    Habits.noteBid({ bid, made: made[0], kept }, today());
    if (kept) Progress.noteBest('bid', bid);
  }
  // Hans has a look at it in any case, once the result has been read.
  setTimeout(() => think(state, true), 1200);
}

function finish() {
  const { state, level, people, hans, alone } = game;
  const { winner, score } = state;
  const { kind, sides, names } = play;
  const won = kind.won ? kind.won(state) : winner === 0;
  const party = partyNow();
  const own = kind.solo || people.length === 3; // everybody for themselves
  const guest = game.guest ?? people[2] ?? people[1];
  // One that was sent may have been seen before, so it's only for fun.
  const counts = !game.sent;
  if (counts) {
    addRecord(chosen, level, won);
    Habits.noteGame(chosen, won, today());
    Progress.noteResult(won);
  }
  if (counts && people.length === 4 && !kind.solo) Habits.noteMate(people[2], won);
  if (counts) Object.entries(kind.records?.(state) ?? {}).forEach(([name, value]) => Progress.noteBest(name, value));
  // Who remembers it: those who played against you, if they won or you did.
  people.forEach((id, i) => {
    if (!counts || !id || (people.length === 4 && !kind.solo && i === 2)) return;
    if (won || kind.Rules.teamOf(i, people.length) === winner) Progress.noteMeeting(id, won, today());
  });
  const days = game.daily ? noteDaily(game, won, own) : null;
  const bear = won && level === 'greu' && people.includes('aron') && Math.random() < 1 / 3;
  const earned = won && counts && !party && Progress.addWin(guest) ? guest : null;
  const two = people.length === 2;
  const glad = (seatNo) => (kind.glad ? kind.glad(state, seatNo) : kind.Rules.teamOf(seatNo, people.length) === winner);
  let title = won ? T.end.won(!two && !own) : T.end.lost(two || own ? names[winner] : null);
  if (kind.title && !(won && kind.won && state.loser === 0)) title = kind.title(state, names);
  shared = null;
  ending = {
    game: state.game,
    hans: state.game === 'minti' ? { lies: toldOfLies(state), names: names.map((name, i) => (i ? shortName(name) : name)) } : { match: state.seed, rounds: hans ?? [] },
    // He was at the table himself, and says so first. Which way is settled once.
    sat: ((at) => (at > 0 ? { role: roleOf({ mate: !own && people.length === 4 && at === 2, won, his: glad(at) }), n: state.seed % 2 } : null))(people.indexOf('hans')),
    code: !party && !game.daily ? codeOf(game) : null,
    path: game.path?.points.length >= LEAST ? { points: game.path.points, names: (own ? names : sides).map(shortName), game: state.game, target: state.options.target, turn: turnOf(game.path.points, winner), tale: kind.staked ? null : taleOf(game.path.points, won), team: !own && people.length === 4, fresh: true } : null,
    won, level, earned, title, party, bear, daily: game.daily ?? null, sides: own ? null : sides, score,
    standing: own ? names.map((name, i) => ({ name, value: kind.purse({ ...state, score }, i), points: score[i] })).sort((a, b) => (kind.live ? a.points - b.points : b.points - a.points)) : null,
    corn: !!kind.corn, count: !kind.corn && !kind.live, letters: !!kind.live,
    lines: people.slice(1).map((id, i) => {
      const moment = glad(i + 1) ? 'castiga' : 'pierde';
      return { id, face: faceFor(moment), line: talk(id, moment, getSettings().chatter) };
    }),
  };
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const loudest = people.findIndex((id, i) => id && glad(i));
  if (getSettings().chatter === 'tace') ending.cry = null;
  else if (won) {
    const first = any(T.strigaturi.mine);
    ending.cry = { choice: [first, any(T.strigaturi.mine.filter((text) => text !== first))], text: null };
  } else if (loudest > 0) ending.cry = { id: people[loudest], text: any(T.strigaturi.theirs[people[loudest]]) };
  // He may not have got to the last round yet.
  if (!kind.solo && !ending.hans.rounds.some(({ deal }) => deal === state.dealNo)) ending.hans.waits = think(state, true);
  play.nextDeal(); // marks it as over
  play.stop();
  play = null;
  mood = null;
  playSound(won ? 'good' : 'bad');
  if (party) {
    const { get, set, order } = PARTIES[party];
    const now = get();
    const next = { ...now, at: now.at + 1, won: now.won + (won ? 1 : 0), ...(party === 'targ' && { took: [...Array.from({ length: now.at }, (_, i) => now.took?.[i] ?? null), won] }) };
    const over = next.at >= order().length;
    // Only the first time in a week counts.
    if (over && party === 'sezatoare' && next.first?.week !== next.week) next.first = { week: next.week, won: next.won };
    set(next);
    if (over && party === 'targ') {
      if (next.won >= PRIZE && !(Progress.getBest().wedding >= PRIZE)) ending.prize = 'first';
      Progress.noteBest('wedding', next.won);
      if (!Progress.eveningOpen() || !Progress.getEvening()) { Progress.setEvening(Progress.getEvening()); ending.opened = true; }
    }
    choose(getSettings().last);
  } else game = null;
  const feast = party === 'targ' && Progress.getFair();
  const fresh = !counts ? [] : Raboj.carve(...Raboj.earnedBy({ state, level, won, best: Progress.getBest(), games: ORDER, daily: days ? streakOn(days, today()) : 0, party: feast ? feast.won : 0 }), ...(bear ? ['urs'] : []), ...(ending.hans.rounds && !ending.hans.waits && Raboj.spotless(ending.hans.rounds) ? ['curat'] : []), ...(Raboj.understood({ won, alone, chatter: getSettings().chatter, foreign: ending.lines.some(({ id }) => hasTongue(id)) }) ? ['talmaci'] : []));
  go('end');
  notched(fresh);
  remindToSave();
  // Said once, after the first game with one of them. A tap is a yes, and the
  // lines on this page are at once in the other language.
  const other = ending.lines.map(({ id }) => id).find(hasTongue);
  if (other && getSettings().hints && getSettings().tongue === 'vorba' && getSettings().chatter !== 'tace' && !getSettings().seen.includes('tongue')) {
    saveSettings({ seen: [...getSettings().seen, 'tongue'] });
    notice({ picture: portrait(other, 'vesel'), face: true, title: T.native.ask[other] ?? T.native.ask.aron, text: T.native.tip, ms: 8000, say, onclick: () => {
      saveSettings({ tongue: 'toata' });
      if (screen === 'end' && !dialog) render();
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

const part = (cls, ...children) => h('div', { class: cls }, ...children);
const toggle = (label, on, change) => {
  const el = button(label, change, 'choice');
  el.setAttribute('aria-pressed', String(on));
  return el;
};
const choices = (label, options, chosen, pick) => h('div', { class: 'choices later', role: 'group', 'aria-label': label },
  h('p', { class: 'label' }, label),
  part('row', Object.entries(options).map(([id, text]) => toggle(text, String(id) === String(chosen), () => pick(id)))));

const signOf = (name) => h('img', { class: 'sign-for', src: `images/${name.includes('/') ? name : `setari/${name}`}.webp`, alt: '', draggable: 'false' });
const shortName = (name) => name.split(' ').at(-1); // Vasile, not badea Vasile
// How the game went, and how a round did, on a slate.
const standing = (names, row) => names.map((name, i) => `${name} ${minus(row[i])}`).join(', ');
function pathSlate(path) {
  const { points, names, game: id, target, turn, tale, team, fresh } = path;
  path.fresh = false; // not drawn anew each time something else on the paper changes
  return part('gone', createSlate({
    title: T.path.title, points, names, fresh, marked: true, told: (i) => `${T.path.step(id, i)}: ${standing(names, points[i])}`,
    goal: target && !KINDS[id].staked ? { value: target, label: T.path.target(target) } : null,
  }), tale && h('p', { class: 'soft' }, 'back' in tale ? T.path.back(T.path.step(id, tale.back), tale.value, team) : T.path.fell(T.path.step(id, tale.fell), tale.by, team)),
  turn && h('p', { class: 'soft' }, T.path.turn(T.path.step(id, turn))));
}
function roundSlate(state, tricks) {
  const names = play.sides.map(shortName);
  const points = [state.points.map(() => 0), ...tricks.map((trick) => trick.points)];
  const goal = state.game === 'cruce' ? { value: state.bid * LEVEL, label: T.path.bid(state.bid, state.bid * LEVEL) } : state.game === 'saizecisase' ? { value: 66, label: '66' } : null;
  return createSlate({ title: T.path.round, points, names, goal, fresh: dialog !== shown, told: (i) => `${T.path.trick(i)}: ${standing(names, points[i])}` });
}

// By the title: four corners pointing out, or in once it's there.
function fullToggle() {
  const el = h('button', { type: 'button', class: 'full-toggle', 'aria-pressed': String(isFull()), 'aria-label': T.setting.full, title: T.setting.full, onclick: () => setFull(!isFull()) });
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${isFull() ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6' : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6'}"/></svg>`;
  return el;
}

// One line of the settings: what it's about, and under it what there is to choose.
const named = (label, note) => h('span', { class: 'label' }, label, note && h('small', {}, note));
const setting = (sign, label, what, note) => h('div', { class: 'setting', role: 'group', 'aria-label': label }, signOf(sign), named(label, note), what);
// Yes or no: an acorn in a groove. The word is drawn by the styles, so what the
// button is called never changes and it keeps the focus.
const acorn = (sign, label, on, change, note) => h('button', { type: 'button', class: 'setting acorn', role: 'switch', 'aria-checked': String(!!on), onclick: () => change(!on) }, signOf(sign), named(label, note), h('i', { 'data-word': on ? T.setting.yes : T.setting.no }));
const planks = (options, now, pick) => part('row', Object.entries(options).map(([id, text]) => toggle(text, String(id) === String(now), () => pick(id))));
// Chosen by how they look. face: a card drawn as it is at the table, in place of a picture.
const pictures = (sign, label, options, now, pick) => setting(sign, label, part('pictures', options.map(({ id, text, src, face, cls = '' }) => h('button', { type: 'button', class: `picture ${cls}`, 'aria-pressed': String(id === now), onclick: () => pick(id) },
  face, src && h('img', { src, alt: '', draggable: 'false' }), h('span', {}, text)))));
// Which pack, and whether its cards have large signs. Asked on the first visit
// and in the settings. after: what else has to be drawn again.
const packs = (after = () => {}) => pictures('icons/carti', T.setting.pack, Object.entries(T.pack.decks).map(([id, text]) => ({ id, text, src: pictureOf('verde-3', id === 'franceze'), cls: 'back-of' })), getSettings().pack, (id) => {
  saveSettings({ pack: id });
  wear();
  redress(document.getElementById('app'));
  after();
  render();
});
const corners = (after = () => {}) => pictures('semne', T.setting.signs, Object.entries(T.setting.corners).map(([id, text]) => ({ id: id === 'mari', text, cls: 'back-of', face: h('span', { class: `card${id === 'mari' ? ' signs' : ''}` }, cardFace('rosu-2', '')) })), signsOn(), (on) => { saveSettings({ signs: on }); after(); render(); });
// What stands beside each rule. An ace and a two say it best themselves.
const RULE_SIGNS = { target: 'raboj/prima', pace: 'viteza', bidAfter: 'icons/carti', maxBid: 'raboj/licitatie', mustBeat: 'raboj/patruzeci', callOn: 'vorba', leadByTwo: 'raboj/serie', drawUntil: 'atingere', sayLast: 'vorba', sameRank: 'icons/carti', aceSkips: 'cards/verde-as', twosDraw: 'cards/rosu-2', gathered: 'taiat', onSnow: 'cards/verso-hans', double: 'icons/carti' };

// Before the next game of a fair, or of an evening.
function gathering(id) {
  const { words, order, now, play: start, best } = PARTIES[id];
  const on = now();
  const games = order();
  const least = id === 'targ' ? 1 : 0;
  const host = id === 'targ' && hostAt(on, on.at);
  return part('paper',
    h('h2', {}, words.title),
    part('scroll', !(id === 'targ' && on.at > 0) && h('p', {}, words.text),
      on?.at > 0 && h('p', {}, words.score(on.won)),
      id === 'targ' && beyond(on) && part('beyond', h('p', { class: 'soft' }, words.beyond), button(signed('again', words.again), anotherFair, 'plaque small')),
      id === 'sezatoare' && part('tonight', games.map((one, i) => part(i < on.at ? 'gone' : '', h('img', { src: `images/chest/sertar-${DRAWERS.indexOf(one) + 1}.webp`, alt: '', width: 500, height: 400 }), h('img', { class: 'who-with', src: portrait(gamesOf(on.week)[i].guest), alt: '', width: 300, height: 300 }), h('b', {}, T.games[one].name)))),
      id === 'targ' && h('ol', { class: 'stalls' }, games.map((one, i) => {
        const took = i < on.at ? on.took?.[i] ?? null : undefined;
        return h('li', { class: i === on.at ? 'now' : took ? 'won' : took === false ? 'lost' : took === null ? 'gone' : '', 'aria-label': `${T.games[one].name}, ${T.people[hostAt(on, i)].name}${took === undefined ? '' : `, ${took ? words.yours : words.theirs}`}` },
          h('img', { src: one === 'popa' ? 'images/cards/popa.webp' : `images/chest/sertar-${DRAWERS.indexOf(one) + 1}.webp`, alt: '', width: 500, height: 400 }),
          h('img', { class: 'who-with', src: portrait(hostAt(on, i)), alt: '', width: 300, height: 300 }));
      })),
      host && part('quote', h('img', { src: portrait(host, on.at === 6 ? 'siret' : 'vesel'), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[host].name), h('span', {}, (on.at === 6 ? words.again7 : words.welcome)[host]))),
      h('p', { class: 'label' }, words.next(T.games[games[on?.at ?? 0]].name)),
      host && ((kind) => { const at = atStall(kind, host); const other = differing(kind, at, getOptions(kind.id)); return other.length > 0 && h('p', { class: 'soft' }, `${other.map(inWords(kind.id, at)).join('. ')}.`); })(KINDS[games[on.at]]),
      typeof best() === 'number' && best() >= least && h('p', { class: 'soft' }, words.best(best()))),
    part('row foot', button(signed('back', T.back), () => go(id === 'targ' ? 'map' : 'cover'), 'quiet away'), button(signed('play', on?.at > 0 ? words.go : words.start), start, 'red')));
}

// What's different at somebody's house, to be read and not changed.
function atHost(id, kind, words) {
  const theirs = Object.entries(rulesAt(id, kind.id));
  return part('at-host', h('p', { class: 'label' }, signOf('casa'), T.setup.at(T.people[id].name)), h('p', { class: 'soft' }, T.setup.atNote),
    theirs.length ? h('ul', {}, theirs.map(([name, value]) => h('li', {}, signOf(RULE_SIGNS[name]), h('span', {}, words.rules[name].label, value !== true && [' ', h('b', {}, words.rules[name].values[value])])))) : h('p', {}, T.setup.asUsual));
}

// Straight to the table, with whatever was chosen the last time. Only for a
// game that's been played, since the others have to be set up first.
function straightTo(id, sound) {
  const going = !!loadGame(id);
  if (!going && !Object.keys(T.setup.levels).some((level) => getRecord(id, level).played)) return null;
  const label = (going ? T.chest.resume : T.chest.again)(T.games[id].name);
  return h('button', { type: 'button', class: 'again', 'aria-label': label, title: label, onclick: () => { playSound(sound); choose(id); if (game) startTable(); else newGame(); } }, h('span', {}));
}

// The other language, in its own name for itself. Not a flag: that's a country.
const speak = (tongue) => { saveSettings({ language: tongue }); location.reload(); };
const otherTongue = () => ((other) => h('button', { type: 'button', class: 'tongue', lang: other, 'aria-label': T.setting.languages[other], onclick: () => speak(other) }, other.toUpperCase()))(language === 'ro' ? 'en' : 'ro');

const screens = {
  cover: () => [
    h('header', { class: 'title' }, h('h1', {}, h('img', { src: 'images/ghinda.webp', alt: '', draggable: 'false' }), T.title),
      part('beneath', part('', h('p', {}, T.tagline),
      // Only here, so an update never interrupts anything.
      part('edition', h('small', {}, T.version(APP_VERSION)), otherTongue(), Updates.updateReady() ? button(signed('talanga', T.update), async () => { if (!await Updates.switchToUpdate()) open('tabs'); }, 'plaque small')
        : hasNews() && button(signed('news', T.news.title), () => open('news'), 'plaque small'))), canGoFull() && fullToggle())),
    part('menu',
      game
        ? [h('button', { type: 'button', class: 'btn red goes-on', 'aria-label': `${T.resumeGame}: ${T.games[chosen].name}`, onclick: startTable }, h('span', { class: 'with-sign' }, signed('play', T.resumeGame)), h('small', {}, T.games[chosen].name)), button(signed('chest', T.chest.title), enter, 'plaque')]
        : h('button', { type: 'button', class: 'btn red big goes-on', 'aria-label': T.deal, onclick: enter }, h('span', { class: 'with-sign' }, signed('play', T.deal)), T.dealMeans && h('small', {}, T.dealMeans)),
      button(((label) => [h('span', { class: 'sheet-of', 'aria-hidden': 'true', 'data-day': Number(today().slice(8)) }, h('img', { src: 'images/things/calendar.webp', alt: '', draggable: 'false' })), label])(Progress.getDays()?.result?.day === today() ? T.daily.done : T.daily.title), () => { dailyDay = today(); shared = null; open('daily'); }, 'plaque'),
      links()),
  ],

  // Asked once, on the first visit. Settings can change it.
  origin: () => part('paper wide',
    h('h2', {}, T.origin.title),
    part('scroll', h('p', { class: 'soft' }, T.origin.note),
      regionMap(IDS, (id) => ({ picture: `images/places/${id}-mic.webp`, name: T.people[id].place, spoken: T.people[id].place, onclick: () => { settle(id); go('looks'); } })),
      // Whoever is from Oaș or Făgăraș may not know at once which one that is.
      h('ul', { class: 'spans' }, IDS.map((id) => h('li', {}, h('button', { type: 'button', onclick: () => { settle(id); go('looks'); } }, h('b', {}, T.people[id].place), h('span', {}, T.region.spans[id])))))),
    part('row foot', button(signed('elsewhere', T.origin.other), () => { settle('other'); go('looks'); }, 'plaque'))),
  // Then what the cards look like. There's an answer already, so it can be passed
  // by. Whoever was here isn't asked about the signs again at the table.
  looks: () => part('paper wide',
    h('h2', {}, T.looks.title),
    part('scroll', h('p', { class: 'soft' }, T.looks.note), packs(), corners()),
    part('row foot', button(signed('play', T.deal), () => { saveSettings({ seen: [...new Set([...getSettings().seen, 'signs'])] }); go('chest'); }, 'red'))),

  chest: () => [
    (room?.leave(), room = createRoom({ stool: !loadGame('popa'), onNotch: notched, say, prize: Progress.getBest().wedding >= PRIZE ? trophy(Progress.getBest().wedding) : null })).wall,
    h('button', { type: 'button', class: 'home', 'aria-label': T.chest.cover, title: T.chest.cover, onclick: () => go('cover') }, h('img', { src: 'images/icons/usa.webp', alt: '', width: 105, height: 132 }), h('span', {}, T.back)),
    h('h2', {}, T.chest.title),
    part('furniture', h('img', { class: 'lid', src: 'images/chest/capac.webp', alt: '', width: 1000, height: 104 }),
      // The cat, the bottle with its glass, the jug and the bowl, at even distances.
      part('on-lid', !room.catOnStool && room.things.cat, room.things.prize, part('pours', room.things.bottle, room.things.glass), room.things.jug, cardBox(), room.things.bowl),
      part('drawers', DRAWERS.map((id, i) => {
        const going = !!loadGame(id);
        return part(`slot${going ? ' going' : ''}`, h('button', { type: 'button', class: `drawer${going ? ' going' : ''}`, onclick: () => { playSound('drawer'); choose(id); go('setup'); } },
          // One that's in use was left pulled out, with its cards in it.
          going && h('span', { class: 'inside', 'aria-hidden': 'true' }, [0, 1, 2].map(() => cardBack())),
          h('img', { class: 'front', src: `images/chest/sertar-${i + 1}.webp`, alt: '', width: 500, height: 400 }),
          h('span', { class: `plate${T.games[id].name.length > 9 ? ' long' : ''}` }, T.games[id].name),
          going && h('small', { class: 'going' }, T.chest.going)),
          straightTo(id, 'drawer'));
      })),
      h('img', { class: 'feet', src: 'images/chest/picioare.webp', alt: '', width: 1000, height: 132 }),
      // The children's game, on a stool of its own: laid out, or left lying.
      part(`stool${loadGame('popa') ? ' left' : ''}`, h('button', { type: 'button', class: 'sit', 'aria-label': [T.chest.popa, loadGame('popa') && T.chest.going].filter(Boolean).join(', '), onclick: () => { playSound('card'); choose('popa'); go('setup'); } },
        h('img', { class: 'wood', src: 'images/things/scaunel.webp', alt: '', width: 359, height: 380 }),
        h('span', { class: 'lying' }, [0, 1, 2].map(() => cardBack()), h('img', { src: 'images/cards/popa.webp', alt: '', width: 320, height: 520 })),
        h('span', { class: 'plate' }, T.games.popa.name)), straightTo('popa', 'card'), room.catOnStool && room.things.cat)),
    part('places-to-go', [
      ['harta', T.map.title, () => go('map')],
      ['raboj', T.records.title, () => { problem = null; leaf = 'records'; open('records'); }],
      ['carte', T.help, () => openHelp(chosen)],
      ['cheie', T.settings, () => open('settings')],
    ].map(([sign, label, act]) => button(signed(sign, label), act, 'walnut plain'))),
  ],

  targ: () => gathering('targ'),
  sezatoare: () => gathering('sezatoare'),

  setup: () => {
    const { partner, level } = getSettings();
    const kind = KINDS[chosen];
    const words = T.games[chosen];
    const options = { ...kind.Rules.DEFAULTS, ...getOptions(chosen) };
    const { hosts } = getSettings();
    const seats = kind.seats(options);
    const two = seats === 2;
    const set = (change) => { saveSettings(change); render(); };
    // The order of the choices is the one in the texts.
    const row = (name) => choices(words.rules[name].label, words.rules[name].values, options[name], (id) => {
      saveOptions(chosen, { [name]: kind.Rules.OPTIONS[name].find((v) => String(v) === id) });
      render();
    });
    // Yes or no is an acorn in a groove, as in the settings.
    const rule = (name) => {
      const { label, note, values } = words.rules[name];
      const keep = (value) => { saveOptions(chosen, { [name]: value }); render(); };
      if (typeof options[name] === 'boolean') return acorn(RULE_SIGNS[name], label, options[name], keep, note);
      return setting(RULE_SIGNS[name], label, planks(values, options[name], (id) => keep(kind.Rules.OPTIONS[name].find((v) => String(v) === id))), note);
    };
    const changed = kind.house.filter((name) => options[name] !== kind.Rules.DEFAULTS[name]);
    // What was chosen, in a line.
    const brief = [...kind.main.filter((name) => name !== 'target').map((name) => words.rules[name].values[options[name]]), T.setup.levels[level],
      kind.main.includes('target') && `${words.rules.target.label.toLowerCase()}: ${words.rules.target.values[options.target]}`.replace(/^(până la|up to):/, '$1'), changed.length > 0 && !hosts && T.setup.changed(changed.length)].filter(Boolean).join(' · ');
    const who = two ? T.setup.against : (kind.solo || seats === 3 ? T.setup.guest : T.setup.partner);
    return part('paper',
      h('h2', {}, words.name),
      part('scroll',
        h('button', { type: 'button', class: 'brief', 'aria-expanded': String(choosing), 'aria-label': `${T.setup.change}: ${T.people[partner].name}, ${brief}`, onclick: () => { choosing = !choosing; render(); } },
          h('img', { src: portrait(partner), alt: '', width: 300, height: 300 }), h('span', {}, h('b', {}, T.people[partner].name), h('small', {}, brief))),
        part('about-it', h('p', { class: 'soft' }, words.about),
        kind.main.includes('players') && row('players'),
        h('div', { class: 'choices later', role: 'group', 'aria-label': who },
          h('p', { class: 'label' }, who),
          part('people', IDS.map((id) => h('button', { type: 'button', class: 'person', 'aria-pressed': String(id === partner), onclick: () => set({ partner: id }) },
            h('img', { src: portrait(id), alt: '', width: 300, height: 300 }),
            h('b', {}, T.people[id].name), h('small', {}, T.people[id].from)))),
          h('p', { class: 'soft' }, [T.people[partner].about, !two && (seats === 3 ? T.setup.otherNote : T.setup.othersNote)].filter(Boolean).join(' ')))),
        part('how-hard',
        part('ways',
          button([h('img', { class: 'face-of', src: portrait('vasile'), alt: '', width: 300, height: 300, draggable: 'false' }), T.lesson.title], () => { learning = chosen; open('lesson'); }, 'plaque'),
          chosen === 'cruce' && button([aboutSign('lacat'), h('span', {}, T.locks.title, h('small', {}, T.locks.count(Progress.getLocks().done.length, LOCKS.length)))], () => { lockAt = Progress.getLocks().at; go('locks'); }, 'plaque')),
        part('later rules', setting('raboj/greu', T.setup.level, planks(T.setup.levels, level, (id) => set({ level: id }))),
          kind.main.filter((name) => name !== 'players').map(rule)),
        hosts && kind.house.length > 0 && atHost(partner, kind, words),
        !hosts && kind.house.length > 0 && h('details', { class: 'later', open: houseOpen, ontoggle: (e) => { houseOpen = e.target.open; } }, h('summary', {}, signOf('casa'), h('span', {}, T.setup.house, changed.length > 0 && h('small', {}, T.setup.changed(changed.length)))),
          h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
          h('p', { class: 'soft' }, T.setup.houseNote),
          kind.house.map(rule),
          changed.length > 0 && button(signed('home', T.setup.usual), () => { saveOptions(chosen, Object.fromEntries(kind.house.map((name) => [name, kind.Rules.DEFAULTS[name]]))); render(); }, 'quiet')),
        button(signed('help', T.help), () => openHelp(chosen), 'plaque'))),
      part('row foot', button(signed('back', T.back), () => go('chest'), 'quiet away'),
        game && button(signed('play', T.resumeGame), startTable, 'plaque'),
        button(signed('play', game ? T.newGame : T.setup.start), newGame, 'red')));
  },

  locks: () => {
    board?.stop();
    const lock = LOCKS[lockAt];
    const guests = IDS.map((_, i) => IDS[(lockAt + i) % IDS.length]);
    lockEnd = null;
    board = createBoard({ lock, people: [null, ...guests.slice(0, 3)], say, onEnd: lockDone });
    const now = board;
    arrived.then(() => { if (board === now) now.begin(); });
    return [
      h('header', { class: 'lock-head' },
        h('h2', {}, T.locks.one(lockAt + 1)),
        h('p', {}, h('b', {}, goalOf(lock)), h('span', { class: 'lock-trump' }, `${T.table.trump}:`, suitImage(lock.trump, T.suits[lock.trump])))),
      board.el,
      lockFoot(),
    ];
  },

  play: () => play.el,

  end: () => {
    const { party } = ending;
    const words = party && PARTIES[party].words;
    const now = party && PARTIES[party].get();
    const done = party && now.at >= PARTIES[party].order().length;
    return framed(`for-end${done ? ' feast' : ''}`, done ? 'feast' : ending.won ? 'won' : 'lost', part('paper',
      h('h2', {}, done ? words.done(now.won) : ending.title),
      part('scroll',
        done && h('p', { class: 'label' }, words.result(now.won)),
        done && party === 'targ' && part('prize', now.won >= PRIZE && h('img', { src: trophy(now.won), alt: '', width: 300, height: 400 }), h('p', {}, words.prize(now.won, ending.prize === 'first'))),
        ending.opened && h('p', {}, T.evening.opened),
        done && h('p', {}, ending.title),
        party && !done && h('p', { class: 'soft' }, `${words.game(now.at)}. ${words.score(now.won)}`),
        ending.earned && part('earned', h('img', { src: backImage(ending.earned), alt: '', width: 320, height: 520 }), h('p', {}, T.unlocked(T.people[ending.earned].place))),
        ending.earned && button(signed('carte', T.stories.of(T.people[ending.earned].name)), () => { visited = ending.earned; open('story'); }, 'plaque'),
        ending.standing
          ? h('ol', { class: 'standing', 'aria-label': ending.letters ? T.end.letters : ending.count ? T.end.scores : T.end.standing }, ending.standing.map(({ name, value }) => h('li', {}, h('span', {}, name), h('b', {}, value, ending.corn && corn()))))
          : h('p', { class: 'final' }, ending.sides.flatMap((name, i) => [h('span', {}, name), h('b', {}, String(ending.score[i]))])),
        ending.path && pathSlate(ending.path),
        hansAtEnd(),
        h('ul', { class: 'said' }, ending.lines.map(({ id, face, line }) => h('li', {}, h('img', { src: portrait(id, face), alt: '', width: 300, height: 300 }),
          h('p', {}, h('b', {}, T.people[id].name), line && inTongue(id, line))))),
        ending.cry && (ending.cry.text
          ? h('blockquote', { class: 'cry' }, h('p', {}, ending.cry.text), ending.cry.id && h('cite', {}, T.people[ending.cry.id].name))
          : part('cries', h('p', { class: 'label' }, T.strigaturi.pick), ending.cry.choice.map((text) => button(text, () => { ending.cry = { text }; playSound('good'); render(); }, 'cry')))),
        ending.bear && part('sight wild', h('img', { src: 'images/places/aron-mic.webp', alt: T.end.bear, width: 420, height: 220 }), h('img', { class: 'bear', src: 'images/things/urs.webp', alt: '', width: 280, height: 188 })),
        ending.code && button([signOf('vorba'), T.sent.send], () => sendGame(ending.code, T.games[chosen].name), 'plaque small'),
        shared && h('p', { class: 'sent', role: 'status' }, shared),
        !party && !ending.daily && h('p', { class: 'soft' }, (({ won, played }) => T.end.record(won, played, T.setup.levels[ending.level]))(getRecord(chosen, ending.level)))),
      party
        ? part('row foot', button(signed('back', words.leave), () => (party === 'targ' ? go('map') : go('cover')), 'quiet'), button(signed('play', done ? words.again : words.go), () => (done || party === 'targ' ? go(party) : PARTIES[party].play()), 'red'))
        : ending.daily ? part('row foot', button(signed('usa', T.end.home), () => go('chest'), 'quiet'),
          Progress.getDays()?.result?.day === ending.daily ? button(signed('send', T.daily.share), sendDaily, 'red') : button(signed('again', T.daily.again), () => playDaily(ending.daily), 'red'))
        : part('row foot', button(signed('usa', T.end.home), () => go('chest'), 'quiet'), button(signed('carti', T.end.again), newGame, 'red'))));
  },
};
// The buttons under a lock: other ones once it's over.
function lockFoot() {
  const last = lockAt === LOCKS.length - 1;
  return part('row lock-foot',
    button(signed('back', T.back), () => go('setup'), 'plaque'),
    button(signed('locks', T.locks.list), () => open('locklist'), 'plaque'),
    !lockEnd ? button(signed('hint', T.locks.help), () => board.help(), 'plaque') : null,
    lockEnd && (lockEnd.open && !last ? button(signed('next', T.locks.next), () => openLock(lockAt + 1), 'red') : button(signed('again', T.locks.retry), () => openLock(lockAt), 'red')));
}
function openLock(n) {
  lockAt = n;
  Progress.setLocks({ ...Progress.getLocks(), at: n });
  dialog = null;
  under = [];
  seen = null; // drawn as if it had just been entered
  render();
}
function lockDone(end) {
  lockEnd = end;
  const { done, at } = Progress.getLocks();
  if (end.open && !end.helped && !done.includes(lockAt)) Progress.setLocks({ done: [...done, lockAt], at });
  document.querySelector('.lock-foot')?.replaceWith(lockFoot());
}
let lockAt = 0;
let lockEnd = null; // how the lock on the table came out
let board = null;
let houseOpen = false;
let choosing = false; // on a phone, whether the choices before a game are out
let helped = 'cruce'; // the game that the help is about

// Only for those who knew it before.
const hasNews = () => { const { news, from } = getSettings(); if (news === T.news.version) return false; if (!from) { saveSettings({ news: T.news.version }); return false; } return true; };
const links = () => part('row to-read',
  button(signed('help', T.help), () => openHelp(chosen), 'quiet light'),
  button(signed('settings', T.settings), () => open('settings'), 'quiet light'),
  button(signed('about', T.about), () => open('about'), 'quiet light'),
  Updates.canInstall() && button(signed('install', T.install), () => (Updates.isApple() ? open('install') : Updates.install()), 'quiet light'));
function openHelp(id) { helped = id; if (dialog) over('help'); else open('help'); }
function enter() { go(getSettings().from ? 'chest' : 'origin'); }
// Somebody from the same place is the first to play with.
function settle(id) { saveSettings({ from: id, ...(IDS.includes(id) ? { partner: id } : {}) }); }

const mute = () => acorn('fara', T.mute, getSettings().muted, (on) => { saveSettings({ muted: on }); updateSound(); render(); });
const volumes = (signs) => Object.entries(T.volumes).map(([id, label], i) => h('label', { class: 'volume' }, signOf(signs[i]), h('span', {}, label), h('div', { class: 'rail', style: `--at: ${getSettings()[id] / 100}` }, h('input', {
  type: 'range', min: 0, max: 100, step: 5, value: getSettings()[id],
  oninput: (e) => { e.target.parentNode.style.setProperty('--at', e.target.value / 100); saveSettings({ [id]: Number(e.target.value) }); updateSound(); },
  onchange: () => { if (id === 'sound') playSound('card'); },
}), h('i'))));

const aboutSign = (name, folder = 'despre') => h('img', { class: 'sign-of', src: `images/${folder}/${name}.webp`, alt: '', draggable: 'false' });

// The leaves of a dialog. They stay on top while what's on them scrolls. When
// there are many, they go sideways.
const tabs = (label, signs, names, now, pick) => h('div', { class: `tabs${Object.keys(signs).length > 3 ? ' many' : ''}`, role: 'group', 'aria-label': label }, Object.entries(signs).map(([id, src]) => h('button', { type: 'button', class: 'tab', 'aria-pressed': String(id === now), onclick: () => { pick(id); render(true); } },
  h('img', { src: `images/${src}.webp`, alt: '', draggable: 'false' }), h('span', {}, names[id]))));

// What a leaf is divided into: words in one row, the open one underlined. When
// there are many, they go sideways, with a mark on the side where there's more.
const shelf = (label, names, now, pick) => part('shelf-of', h('div', { class: 'shelf', role: 'group', 'aria-label': label, onscroll: (e) => sidesOf(e.target) }, Object.entries(names).map(([id, name]) => h('button', { type: 'button', 'aria-pressed': String(id === now), onclick: () => pick(id) }, name))));
function sidesOf(row) {
  row.parentNode.classList.toggle('before', row.scrollLeft > 4);
  row.parentNode.classList.toggle('after', row.scrollWidth - row.clientWidth - row.scrollLeft > 4);
}

const exhibits = ({ parts }, id, textOf) => Object.entries(parts).map(([what, title]) => textOf(what) && h('section', { class: 'exhibit' },
  h('img', { src: `images/muzeu/${what}-${id}.webp`, alt: '', loading: 'lazy' }), h('div', {}, h('h4', {}, title), h('p', {}, textOf(what)))));

// One place, as in a small museum.
const tour = (id) => part('tour',
  h('section', { class: 'telling' }, h('img', { src: `images/obiceiuri/${id}.webp`, alt: T.region.scenes[id], width: 460, height: 440 }), h('h3', {}, T.people[id].place), h('p', {}, T.region.places[id])),
  h('section', { class: 'telling' }, h('h4', {}, T.region.grai), h('p', {}, T.region.speech[id])),
  exhibits(T.region, id, (what) => T.region[what][id]),
  h('section', { class: 'lands' }, h('h4', {}, T.region.landsTitle),
    h('ul', {}, T.region.lands[id].map(([name, text, picture]) => h('li', {}, picture && h('img', { src: `images/tari/${picture}.webp`, alt: '', width: 320, height: 311, loading: 'lazy' }), h('p', {}, h('b', {}, name), text))))),
  // Hans's own people have a part to themselves, with what they wore and baked.
  id === 'hans' ? [
    h('section', { class: 'telling' }, h('img', { src: 'images/obiceiuri/sasi.webp', alt: T.region.saxons.scene, width: 460, height: 436, loading: 'lazy' }), h('h4', {}, T.region.saxons.title), h('p', {}, T.region.saxons.text)),
    exhibits(T.region, 'sasi', (what) => T.region.saxons[what]),
  ] : h('section', { class: 'telling' }, h('h4', {}, T.region.othersTitle), h('p', {}, T.region.others[id])),
  readUp(() => notched(Raboj.readAbout(id))));

// What the year brings, the feast that's on first.
const year = () => {
  const now = feastOf(new Date());
  const picture = { pasti: 'table/oua', craciun: 'table/cozonac' };
  const row = (id) => { const [name, when, text] = T.calendar.feasts[id]; return h('li', { class: id === now ? 'now' : '' }, h('img', { src: `images/${picture[id] ?? `calendar/${id}`}.webp`, alt: '', loading: 'lazy' }), h('p', {}, h('b', {}, name), h('small', {}, id === now ? `${T.calendar.now}, ${when}` : when), text)); };
  return [h('h3', {}, T.calendar.title), h('p', { class: 'soft' }, T.calendar.intro), h('ul', { class: 'year' }, now && row(now), Object.keys(FEASTS).filter((id) => id !== now).map(row))];
};
// Comes after the last line of something worth reading. Whoever stays there for
// a moment has read it, or has at least gone through all of it.
const readUp = (done) => {
  const end = h('span', { class: 'read-up', 'aria-hidden': 'true' });
  let wait = 0;
  const watch = new IntersectionObserver(([{ isIntersecting }]) => {
    clearTimeout(wait);
    if (isIntersecting) wait = setTimeout(() => { watch.disconnect(); if (end.isConnected) done(); }, 1200);
  });
  watch.observe(end);
  return end;
};
// The box on the chest: its lid goes up first, and then the cards come out.
const cardBox = () => {
  const box = stands('cutie', () => {
    if (box.classList.contains('opened')) return;
    playSound('drawer');
    box.classList.add('opened');
    setTimeout(() => { if (box.isConnected && !dialog) open('pack'); }, still() ? 0 : 480);
  });
  box.append(prop('cutie-deschisa', 'below'), prop('cutie-deschisa', 'raised'));
  return box;
};

// These are read or gone through, so they're all as high as the screen lets
// them be, and what's on top doesn't jump when the rest gets shorter.
const TALL = ['settings', 'help', 'about', 'note', 'records', 'map', 'lexicon', 'visit', 'review', 'lesson', 'story', 'locklist', 'hans', 'pack', 'one', 'history'];

const afterLesson = () => [button(signed('again', T.lesson.again), () => startLesson(game.lesson), 'quiet'), button(signed('play', T.lesson.play), () => { saveSettings({ partner: 'vasile' }); leaveTable('setup'); }, 'red')];

// Three leaves of the same book: what was won, what was cut on the stick, and how one plays.
const results = {
  records: () => {
    const levels = Object.keys(T.setup.levels);
    const rows = Object.keys(KINDS).map((id) => [id, levels.map((level) => getRecord(id, level))]).filter(([, list]) => list.some((r) => r.played));
    const best = Progress.getBest();
    return {
      title: T.records.title,
      body: [
        rows.length ? h('table', {},
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, T.records.game), levels.map((level) => h('th', { scope: 'col' }, T.setup.levels[level])))),
          h('tbody', {}, rows.map(([id, list]) => h('tr', {}, h('th', { scope: 'row' }, T.games[id].name), list.map(({ won, played }) => h('td', {}, played ? `${won}/${played}` : '–')))))) : h('p', {}, T.records.none),
        best.streak > 0 && h('p', {}, T.records.streak(best.streak)),
        best.bid > 0 && h('p', {}, T.records.bid(best.bid)),
        best.lies > 0 && h('p', {}, T.records.lies(best.lies)),
        best.wedding > 0 && h('p', {}, T.fair.best(best.wedding)),
        h('p', { class: 'soft' }, T.records.fileNote),
        problem && h('p', { class: 'problem', role: 'alert' }, problem),
        part('row', button(signed('keep', T.records.save), saveFile, 'plaque'), button(signed('take', T.records.load), chooseFile, 'plaque')),
        part('row', button(signed('restart', T.records.wipe), () => over('wipe'), 'plaque small')),
      ],
    };
  },
  tally: () => ({
    title: T.raboj.title,
    body: [
      h('p', { class: 'label' }, T.raboj.count(Raboj.cut(), Raboj.NOTCHES.length)),
      h('p', { class: 'soft' }, T.raboj.note),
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
    const own = every || looked.game === 'cruce'; // what's only known about Cruce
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

// Every trick of a finished round, and who took it.
function toldAgain(state) {
  const { Rules, best } = play.kind;
  const { length } = game.people;
  return h('ol', { class: 'retold' }, retell(state, { teamOf: Rules.teamOf, worth: Rules.worth ?? pointsOf }, length).map(({ cards, winner, worth, bonus, calls, points }, i) => {
    const top = winner === null ? null : best(cards, state.trump, length);
    return h('li', { class: thought.key === roundKey(state) && thought.found?.at === i ? 'broke' : '' },
      h('p', {}, h('b', {}, `${i + 1}. ${winner === null ? T.review.ended : T.review.took(play.names[winner], winner === 0)}`), h('span', {}, winner !== null && `+${worth}`), h('small', {}, points.join(' – '))),
      part('lately signs', cards.map(({ seat: at, card }) => h('figure', { class: card === top ? 'best' : '' }, part('card', cardFace(card)), h('figcaption', {}, shortName(play.names[at]))))),
      thought.key === roundKey(state) && thought.found?.at === i && part('instead', thought.found.instead && part('card', cardFace(thought.found.instead)), h('p', {}, h('b', {}, T.review.here), T.review.instead(thought.found.instead))),
      calls.map((call) => h('p', { class: 'called' }, `${play.names[call.seat]}: ${T.table.call(call.points, call.suit)}`)),
      bonus > 0 && h('p', { class: 'called' }, T.review.last(bonus)));
  }));
}

// Room for two pages side by side, as in style.css.
const isWide = () => matchMedia('(min-width: 1200px) and (min-height: 640px)').matches;
function besideMap() {
  visited ??= getSettings().partner;
  const { title, body, end } = dialogs.visit();
  return h('aside', { class: 'beside' }, h('h3', {}, title), body, end.at(-1));
}

const dialogs = {
  // What's played by at this table. Only to be read: they don't change halfway.
  rules: () => {
    const kind = KINDS[chosen];
    const { options } = game.state;
    // Next to how they play it themselves, or at a table of their own, to how it usually is.
    const mine = differing(kind, options, getOptions(chosen));
    const other = mine.length ? mine : differing(kind, options, {});
    const home = getSettings().hosts && kind.house.length > 0 && !atDaily() && !partyNow() && !game.sent && !game.lesson;
    const row = (name) => {
      const { label, note, values } = T.games[chosen].rules[name];
      return h('li', { class: other.includes(name) ? 'other' : null }, signOf(RULE_SIGNS[name]),
        h('div', {}, h('p', {}, h('span', {}, label), h('b', {}, values[options[name] ?? kind.Rules.DEFAULTS[name]])),
          other.includes(name) && h('em', {}, mine.length ? T.house.other : T.house.unusual), note && h('small', {}, note)));
    };
    return {
      title: T.house.title,
      body: [
        h('p', { class: 'label' }, atFair() ? `${T.fair.title}: ${T.people[game.guest].name}` : home ? T.setup.at(T.people[game.guest].name) : T.games[chosen].name),
        h('ul', { class: 'house-rules' }, [...kind.main.filter((name) => name !== 'players'), ...other, ...kind.house.filter((name) => !other.includes(name))].map(row)),
        !kind.house.length && h('p', { class: 'soft' }, T.setup.asUsual),
        part('row', button(signed('carte', T.help), () => openHelp(chosen), 'plaque')),
      ],
      end: button(signed('back', T.close), () => open(null), 'red'),
    };
  },
  pause: () => ({
    title: T.paused,
    body: [
      button(signed('carte', T.help), () => openHelp(chosen), 'plaque'), button([signOf('casa'), T.house.title], () => over('rules'), 'plaque'), button(signed('cheie', T.settings), () => over('settings'), 'plaque'), hasKeys() && button([signOf('atingere'), T.keys.title], () => over('keys'), 'plaque'), mute(),
      !partyNow() && !atDaily() && !game.lesson && codeOf(game) && button([signOf('vorba'), T.sent.send], () => sendGame(codeOf(game), T.games[chosen].name), 'plaque'),
      shared && h('p', { class: 'sent', role: 'status' }, shared),
      h('p', { class: 'soft' }, game.trial ? T.round.trial : game.sent ? T.sent.stay : T.leaveNote, ' ', partyNow() && PARTIES[partyNow()].words.game(PARTIES[partyNow()].get().at + 1), atDaily() && T.daily.title),
    ],
    end: [button(signed('usa', T.leave), () => leaveTable(atFair() ? 'map' : atEvening() ? 'cover' : atDaily() || game.sent ? 'cover' : 'chest'), 'quiet'), button(signed('play', T.resume), () => open(null), 'red')],
  }),
  settings: () => {
    const s = getSettings();
    const set = (change) => { saveSettings(change); play?.redraw(); render(); };
    const some = (sign, label, options, now, pick) => setting(sign, label, planks(options, now, pick));
    const inPairs = (el) => { el.classList.add('pairs'); return el; }; // on a phone
    const nameOf = (id) => T.people[id].place;
    const backs = IDS.filter(Progress.hasBack);
    const places = IDS.filter(Progress.hasPlace);
    return {
      title: T.settings,
      top: tabs(T.setting.parts, { masa: 'icons/carti', vedere: 'raboj/blide', sunet: 'setari/muzica' }, T.setting.tabs, tab, (id) => { tab = id; }),
      body: [
        ...{ masa: () => [
          h('h3', { class: 'group-of' }, T.setting.groups.joci),
          some('viteza', T.setting.speed, T.setting.speeds, s.speed, (id) => set({ speed: id })),
          some('atingere', T.setting.tap, T.setting.taps, tapsNow(), (id) => set({ taps: id })),
          acorn('maini/ultima', T.setting.throws, s.throws, (on) => set({ throws: on }), T.setting.throwsNote),
          acorn('icons/carti', T.setting.sorts, s.sorts, (on) => set({ sorts: on }), T.setting.sortsNote),
          acorn('taiat', T.setting.ritual, s.ritual, (on) => set({ ritual: on })),
          s.ritual && acorn('maini/trag', T.setting.deals, s.deals, (on) => set({ deals: on }), T.setting.dealsNote),
          h('h3', { class: 'group-of' }, T.setting.groups.ajutor),
          acorn('vorba', T.setting.chibit, s.chibit, (on) => set({ chibit: on }), T.setting.chibitNote),
          acorn('puncte', T.setting.points, showsPoints(screen === 'play' ? game.level : s.level), (on) => set({ points: on }), T.setting.pointsNote),
          // Asking for the tips again starts them from the beginning.
          acorn('indicii', T.setting.hints, s.hints, (on) => set({ hints: on, seen: [] })),
          some('casa', T.setting.tellRules, T.setting.tellRulesWhen, s.rules, (id) => set({ rules: id })),
          acorn('raboj/licitatie', T.setting.learns, s.learns, (on) => set({ learns: on }), T.setting.learnsNote),
          h('h3', { class: 'group-of' }, T.setting.groups.reguli),
          acorn('casa', T.setting.hosts, s.hosts, (on) => set({ hosts: on }), T.setting.hostsNote),
        ],
        vedere: () => [
          some('vorba', T.setting.language, T.setting.languages, language, (id) => { if (id !== language) speak(id); }),
          h('p', { class: 'soft' }, T.setting.languageNote),
          some('litere', T.setting.letters, T.setting.sizes, s.letters, (id) => set({ letters: id })),
          canGoFull() && acorn('ecran', T.setting.full, isFull(), setFull, T.setting.fullNote),
          some('table/lampa-sus', T.setting.light, T.setting.lights, s.light, (id) => { setLight(id); render(); if (id === 'stinsa') notched(Raboj.carve('lampa')); }),
          acorn('litere', [T.setting.old, ' ', h('b', { class: 'old-letters' }, T.setting.oldWord)], s.old, (on) => set({ old: on })),
          packs(() => play?.redraw()),
          h('p', { class: 'soft' }, T.setting.packNote),
          corners(() => play?.redraw()),
          pictures('icons/carti', T.setting.cards, Object.entries(T.setting.ages).map(([id, text]) => ({ id, text, src: `images/setari/carti-${id}.webp` })), s.cards, (id) => set({ cards: id })),
          pictures('casa', T.setting.from, [...IDS.map((id) => ({ id, text: nameOf(id), src: `images/places/${id}-mic.webp` })), { id: 'other', text: T.origin.other, cls: 'plain' }], s.from, (id) => { settle(id); render(); }),
          backs.length > 1 && pictures('icons/carti', T.setting.backs, backs.map((id) => ({ id, text: nameOf(id), src: backImage(id), cls: 'back-of' })), Progress.currentBack(), (id) => set({ back: id })),
          places.length > 0 && pictures('casa', T.setting.place, [{ id: 'none', text: T.setting.inside, src: `images/table-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp` }, ...places.map((id) => ({ id, text: nameOf(id), src: `images/places/${id}-mic.webp` }))], Progress.currentPlace() ?? 'none', (id) => { set({ place: id }); dress(); }),
        ],
        sunet: () => [
          ...volumes(['efecte', 'muzica', 'icons/talanga']),
          acorn('fara', T.mute, s.muted, (on) => { saveSettings({ muted: on }); updateSound(); render(); }),
          canFeel() && acorn('maini/bat', T.setting.haptics, feels(), (on) => { set({ haptics: on }); feel('pound'); }, T.setting.hapticsNote),
          some('vorba', T.setting.chatter, T.setting.chatters, s.chatter, (id) => set({ chatter: id })),
          inPairs(some('litere', T.setting.tongue, T.setting.tongues, s.tongue, (id) => { if (id !== 'singur') explained(); set({ tongue: id }); })),
          h('p', { class: 'soft' }, T.setting.tongueNote),
        ] }[tab]().filter(Boolean),
      ],
    };
  },
  help: () => ({
    title: screen === 'play' ? T.games[helped].name : T.help,
    // During a game only its own rules are of use.
    top: screen !== 'play' && tabs(T.chest.title, Object.fromEntries(Object.keys(KINDS).map((id) => [id, id === 'popa' ? 'cards/popa' : `chest/sertar-${DRAWERS.indexOf(id) + 1}`])), Object.fromEntries(Object.keys(KINDS).map((id) => [id, T.games[id].name])), helped, (id) => { helped = id; }),
    body: [
      T.games[helped].named && h('p', { class: 'soft named' }, T.games[helped].named),
      part('prose', T.games[helped].help.map(({ title, cards, text }) => [
        title && h('h3', {}, title),
        cards && part('samples signs', cards.map((card) => part('card', cardFace(card)))),
        h('p', {}, text),
      ]), h('p', { class: 'soft' }, T.helpWords)),
      part('ways', screen !== 'play' && button([h('img', { class: 'face-of', src: portrait('vasile'), alt: '', width: 300, height: 300, draggable: 'false' }), T.lesson.title], () => { learning = helped; over('lesson'); }, 'plaque'),
        button([signOf('vorba'), h('span', {}, T.words.title)], () => readIn('lexicon'), 'plaque'),
        toThePack('plaque'),
        hasKeys() && button([signOf('atingere'), h('span', {}, T.keys.title)], () => over('keys'), 'plaque')),
    ],
  }),
  keys: () => ({
    title: T.keys.title,
    body: T.keys.parts.map(({ title, rows }) => [h('h3', {}, title), h('dl', { class: 'keys' }, rows.map(([names, text]) => [h('dt', {}, names.split(' ').map((name) => h('kbd', {}, name))), h('dd', {}, text)]))]),
  }),
  // Over the chest, so it's there at once and so is the chest when it's put away.
  map: () => {
    const top = tabs(T.map.title, { map: 'icons/harta', region: 'harta/biserica', lexicon: 'setari/vorba' }, T.map.leaves, atlas, (id) => { atlas = id; });
    if (atlas !== 'map') { const { leaves: [label, , names, now, pick], body } = dialogs[atlas](); return { title: T.map.leaves[atlas], top, body: [shelf(label, names, now, (id) => { pick(id); render(true); }), body] }; }
    const left = Progress.placesLeft();
    const party = Progress.getFair();
    const on = party && party.at < ORDER.length;
    const fair = button(signed(left ? 'locks' : 'fair', left ? T.map.fairLocked(left) : on ? T.map.fairOn(party.at + 1) : T.map.fair), () => go('targ'), 'red');
    fair.disabled = left > 0;
    return {
      title: T.map.title,
      top,
      body: [
        h('p', { class: 'soft' }, T.map.note),
        regionMap(IDS, (id) => {
          const wins = Progress.winsWith(id);
          const { place, name } = T.people[id];
          return { picture: portrait(id), name: place, wins: Math.min(wins, Progress.NEEDED), of: Progress.NEEDED, won: Progress.hasPlace(id), spoken: `${place}, ${name}, ${T.map.winsSpoken(wins)}`, onclick: () => { visited = id; if (isWide()) { render(); } else over('visit'); } };
        }),
        isWide() && besideMap(),
      ],
      end: [button(signed('back', T.close), () => open(null), 'quiet away'), fair],
    };
  },
  // Before sitting down with badea Vasile.
  lesson: () => ({
    title: T.lesson.title,
    body: [
      part('quote', h('img', { src: portrait('vasile', 'vesel'), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people.vasile.name), h('span', {}, T.lesson.of[learning].hello))),
      part('samples signs', T.lesson.of[learning].cards.map((card) => part('card', cardFace(card)))),
      T.lesson.of[learning].before.map((text) => h('p', {}, text)),
    ],
    end: [button(signed('back', T.close), () => open(null), 'quiet away'), button(signed('help', T.lesson.start), () => startLesson(learning), 'red')],
  }),
  story: () => ({
    title: T.stories[visited].title,
    body: [
      part('sight', h('img', { src: `images/places/${visited}-mic.webp`, alt: '', width: 420, height: 220 }), h('img', { class: 'host', src: portrait(visited, 'vesel'), alt: '', width: 300, height: 300 })),
      part('prose', T.stories[visited].text.map((text) => h('p', {}, text)), h('p', { class: 'soft' }, T.stories.told(T.people[visited].name))),
    ],
  }),
  locklist: () => {
    const { done } = Progress.getLocks();
    return {
      title: T.locks.title,
      body: [
        h('p', {}, T.locks.note),
        h('p', { class: 'label' }, T.locks.count(done.length, LOCKS.length)),
        [3, 4, 5].map((size) => [h('h3', {}, T.locks.size(size)), part('lock-list', LOCKS.map((lock, i) => lock.hands[0].length === size && h('button', { type: 'button', class: `lock-no${done.includes(i) ? ' done' : ''}`, 'aria-current': i === lockAt ? 'true' : null, 'aria-label': done.includes(i) ? `${i + 1}, ${T.locks.isOpen}` : null, onclick: () => openLock(i) }, String(i + 1))))]),
      ],
    };
  },
  hint: () => ({
    title: T.hints.title,
    body: [h('p', {}, T.hints.tips[hint])],
    end: [button(signed('hint', T.hints.off), () => { saveSettings({ hints: false }); open(null); }, 'quiet'), button(signed('fine', T.hints.ok), () => open(null), 'red')],
  }),
  round: () => {
    const { state } = game;
    const { title, intro, rows, change, note } = play.kind.summary(state, play.names);
    const sign = (n) => (n > 0 ? `+${n}` : minus(n));
    const line = (label, values, cls) => h('tr', { class: cls }, h('th', { scope: 'row' }, label), values.map((v) => h('td', {}, String(v))));
    const last = state.winner !== null;
    return {
      title,
      body: [
        mood?.line && part('quote', h('img', { src: portrait(mood.id, mood.face), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[mood.id].name), inTongue(mood.id, mood.line))),
        intro && h('p', {}, intro),
        h('table', {},
          h('thead', {}, h('tr', {}, h('td', {}), play.sides.map((name) => h('th', { scope: 'col' }, name)))),
          h('tbody', {},
            rows.filter(Boolean).map(([label, values]) => line(label, values)),
            line(T.round.score, change.map(sign), 'strong'),
            line(T.round.after, state.score.map(minus), 'chalk'))),
        isWide() && [undefined, 'cruce'].includes(game.lesson) && h('aside', { class: 'beside' }, h('h3', {}, T.review.title), toldAgain(state)),
        costly(state),
        h('p', { class: 'soft' }, note),
        // The others begin halfway, so there's no whole round to look at.
        [undefined, 'cruce'].includes(game.lesson) && button(signed('carti', T.review.title), () => over('review'), 'plaque'),
        // Another go at it, with the same cards.
        !game.lesson && !game.trial && change[0] < Math.max(...change) && button([signOf('maini/iau'), h('span', {}, T.round.again)], tryAgain, 'plaque'),
        game.trial && h('p', { class: 'soft' }, T.round.trial),
      ],
      end: game.lesson ? afterLesson() : game.trial ? [button(signed('again', T.round.again), tryAgain, 'quiet'), button(signed('play', T.round.back), backToGame, 'red')] : [button(signed('next', last ? T.round.end : T.round.next), () => { if (last) finish(); else { closeAll(); play.nextDeal(); } }, 'red')],
    };
  },
  // The games that show their result at the table have only this left to say.
  taught: () => ({
    title: T.lesson.done,
    body: [part('quote', h('img', { src: portrait('vasile', 'vesel'), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people.vasile.name), h('span', {}, T.lesson.of[game.lesson].end)))],
    end: afterLesson(),
  }),
  // Only from the result, so it tells nothing to whoever is still playing.
  review: () => {
    const { state, people } = game;
    const { Rules } = play.kind;
    const septic = state.game === 'septic';
    const tricks = retell(state, { teamOf: Rules.teamOf, worth: Rules.worth ?? pointsOf }, people.length);
    return {
      title: T.review.title,
      body: [
        hansSays(state),
        h('p', { class: 'soft' }, septic ? T.review.septic : T.review.note),
        tricks.length + 1 >= LEAST && roundSlate(state, tricks),
        h('p', { class: 'about-round' }, h('span', {}, state.trump && [`${T.table.trump}:`, suitImage(state.trump), T.suits[state.trump]]), h('span', {}, play.sides.map(shortName).join(' – '))),
        toldAgain(state),
      ],
    };
  },
  last: () => {
    const { state } = game;
    const { cards, winner } = state.tricks.at(-1);
    const best = play.kind.best(cards, state.trump, game.people.length);
    return {
      title: T.table.last,
      body: [
        part('lately signs', cards.map(({ seat: at, card }) => h('figure', { class: card === best ? 'best' : '' }, part('card', cardFace(card)), h('figcaption', {}, play.names[at])))),
        h('p', {}, T.table.tookLast(play.names[winner], winner === 0)),
      ],
    };
  },
  // The cards by themselves: to look at, to shuffle, and where they come from.
  pack: () => {
    const says = T.pack;
    const lay = (order, how) => { pack = { ...pack, order }; playSound(how === 'cut' ? 'cut' : 'shuffle'); gather(document.querySelector('.laid-out'), pack.order, how); };
    return {
      title: says.title,
      top: tabs(says.title, { carti: 'icons/carti', poveste: 'icons/carte' }, says.leaves, pack.leaf, (id) => { pack = { ...pack, leaf: id }; }),
      body: pack.leaf === 'poveste' ? [
        SCENES.map((id) => h('section', { class: 'scene' }, h('img', { src: `images/pachet/${id}.webp`, alt: '', width: 960, height: 640 }), h('h3', {}, says.story[id][0]), h('p', {}, says.story[id][1]))),
        h('p', { class: 'soft' }, says.ours, ' ', says.sources), readUp(() => notched(Raboj.carve('poveste'))),
      ] : [
        shelf(says.which, says.decks, packFrench() ? 'franceze' : 'ardelenesti', (id) => { pack = { ...pack, deck: id }; playSound('fila'); render(); }),
        part('pack-does', button([signOf('maini/toate'), h('span', {}, says.shuffle)], () => lay(shuffled(pack.order, Math.random), 'shuffle'), 'plaque small'),
          button([signOf('setari/taiat'), h('span', {}, says.cut)], () => lay(cutAt(pack.order, 6 + Math.floor(Math.random() * 20)), 'cut'), 'plaque small'),
          button([signOf('icons/carti'), h('span', {}, says.sort)], () => { pack.down = false; lay([...IN_ORDER], 'sort'); render(); }, 'plaque small'),
          button([signOf('maini/schimb'), h('span', { class: 'either', 'data-other': pack.down ? says.down : says.up }, pack.down ? says.up : says.down)], () => { pack = { ...pack, down: !pack.down }; playSound('card'); render(); }, 'plaque small')),
        h('p', { class: 'soft' }, says.note, packFrench() && ` ${says.french.note}`),
        h('ul', { class: 'laid-out', 'data-own-pack': true }, pack.order.map((card, i) => h('li', { 'data-card': card }, h('button', { type: 'button', class: 'card', 'aria-label': pack.down ? says.hidden(i + 1) : packName(card), onclick: () => { pack = { ...pack, at: card, back: pack.down }; playSound('card'); over('one'); } }, pack.down ? cardBack() : cardFace(card, '', packFrench()))))),
        h('h3', {}, says.backs),
        h('ul', { class: 'laid-out backs-of' }, IDS.map((id) => h('li', { 'data-card': `verso-${id}` }, h('button', { type: 'button', class: 'card', 'aria-label': says.backOf(T.people[id].place), onclick: () => { pack = { ...pack, at: `verso-${id}`, back: false }; playSound('card'); over('one'); } }, h('img', { src: backImage(id), alt: '', width: 320, height: 520, draggable: 'false' }))))),
      ],
    };
  },
  one: () => {
    const says = T.pack;
    const verso = pack.at.startsWith('verso-');
    const row = verso ? IDS.map((id) => `verso-${id}`) : pack.order;
    const next = (step) => row[(row.indexOf(pack.at) + step + row.length) % row.length];
    // Only what's told about it is changed: the rest of the page stays as it is.
    const go = (step) => {
      pack = { ...pack, at: next(step) };
      playSound('card');
      const sheet = document.querySelector('#overlay .sheet.one');
      const { title, about } = aboutCard();
      sheet.querySelector('h2').textContent = title;
      sheet.setAttribute('aria-label', title);
      const place = sheet.querySelector('.about-card');
      place.replaceChildren(...about.childNodes);
      if (!still()) place.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      say(title);
    };
    const { title, about } = aboutCard();
    return {
      title,
      body: [
        viewer({ card: pack.at, french: packFrench(), back: verso ? null : `verso-${Progress.currentBack()}`, turned: pack.back, says, next, onTurn: (back) => { pack.back = back; playSound('card'); }, onStep: go }),
        about,
      ],
      end: [button(signed('box', says.toPack), () => open(null), 'red')],
    };
  },
  // The whole game once more, from the end screen.
  hans: () => {
    const { game: id, hans: { rounds, lies, names } } = ending;
    const says = T.hans;
    const cards = (list) => part('lately signs', list.map(([card, label]) => h('figure', {}, part('card', cardFace(card)), h('figcaption', {}, label))));
    return {
      title: says.title,
      body: [
        h('p', { class: 'soft' }, says.note[id]),
        h('ol', { class: 'retold' }, lies ? lies.list.map((one) => {
          const { who, text } = says.claim(one, names);
          return h('li', { class: one.impossible ? 'broke' : '' }, h('p', {}, h('b', {}, who)), part('instead', part('card', cardFace(one.card)), h('p', {}, text)));
        }) : rounds.map(({ deal, at, card, instead, loss, whose, ...one }) => h('li', {},
          h('p', {}, h('b', {}, says.round(deal + 1, id)), loss > 0 && at !== undefined && h('span', {}, says.trick(at + 1))),
          !loss ? h('p', {}, says.fine) : id === 'douazecisiunu' ? h('p', {}, ((text) => text[0].toUpperCase() + text.slice(1))(says.at21(one)))
            : [card ? cards([[card, says.gave]]) : h('p', {}, says.left), part('instead', instead && part('card', cardFace(instead)), h('p', {}, `${T.review.instead(instead)} ${T.review.why(loss, id, whose)}`))]))),
      ],
    };
  },
  daily: () => {
    const { game: id, guest, others } = gameOf(dailyDay);
    const kind = KINDS[id];
    const people = seat(kind.seats({ ...kind.Rules.DEFAULTS, ...kind.short }), guest, others).filter(Boolean);
    const days = Progress.getDays() ?? NO_DAYS;
    const done = days.result?.day === dailyDay ? days.result : null;
    const old = dailyDay !== today();
    const streak = streakOn(days, today());
    return {
      title: old ? T.daily.of(dailyDay) : T.daily.title,
      body: [
        part('today', part('calendar', h('img', { src: 'images/things/calendar.webp', alt: '', width: 170, height: 260 }), h('b', {}, String(Number(dailyDay.slice(8)))), h('small', {}, T.daily.month(dailyDay))),
          h('div', {}, h('p', { class: 'what' }, T.games[id].name), part('faces', people.map((who) => h('img', { src: portrait(who), alt: '', width: 300, height: 300 }))))),
        h('p', {}, T.daily.with(people.map((who) => T.people[who].name))),
        done && !old && h('p', { class: 'label' }, T.daily.result(done.text)),
        streak > 1 && h('p', { class: 'soft' }, T.daily.streak(streak)),
        h('p', { class: 'soft' }, T.daily.note, ' ', old ? T.daily.old : !done && T.daily.once),
        shared && h('p', { class: 'sent', role: 'status' }, shared),
        !old && Progress.eveningOpen() && part('weekly', h('h3', {}, T.evening.title), h('p', {}, T.evening.text), eveningNow().first?.week === weekOf(today()) && h('p', { class: 'soft' }, T.evening.best(eveningNow().first.won)),
          button([signOf('casa'), ((at) => (at ? T.map.eveningOn(at + 1) : T.map.evening))(eveningNow().at)], () => go('sezatoare'), 'plaque')),
      ],
      end: [
        button(signed('back', T.close), () => open(null), 'quiet away'),
        done && button(signed('send', T.daily.share), sendDaily, 'plaque'),
        button(signed('play', done ? T.daily.again : T.daily.play), () => playDaily(dailyDay), 'red'),
      ],
    };
  },
  // Only as a leaf of the map.
  region: () => ({
    title: T.region.title,
    leaves: [T.region.pick, null, { toate: T.region.all, ...Object.fromEntries(IDS.map((id) => [id, T.people[id].place])), an: T.region.year }, toured, (id) => { toured = id; }],
    body: toured === 'an' ? year() : [
      toured === 'toate' ? [
        T.region.intro.map((text) => h('p', { class: 'telling' }, text)),
        h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
        h('section', { class: 'telling' }, h('h3', {}, T.region.cards), part('samples', ['rosu-as', 'duba-as', 'verde-as', 'ghinda-as', 'ghinda-3'].map((card) => part('card', cardFace(card, nameIn(T, card, false), false)))), h('p', {}, T.region.aboutCards), part('row to-pack', toThePack())),
      ] : tour(toured),
    ],
  }),
  lexicon: () => {
    const heard = Lexicon.heard();
    const from = (text) => text && h('small', {}, text);
    return {
      title: T.words.title,
      leaves: [T.words.title, { oameni: 'setari/vorba', carti: 'icons/carti', sat: 'setari/casa' }, T.words.groups, group, (id) => { group = id; }],
      body: [
        group === 'oameni' && [h('p', { class: 'soft' }, T.words.intro), h('p', { class: 'label' }, T.words.count(Lexicon.countHeard(), T.words.people.length))],
        h('ul', { class: 'wordlist' }, (group === 'oameni' ? T.words.people : group === 'carti' ? T.words.cards : T.words.village).map(({ word, means, from: whence }) => {
          if (group !== 'oameni') return h('li', {}, h('p', {}, h('b', {}, word), means, from(whence)));
          // Whoever said it, or who might.
          const [id, line] = heard[word] ?? [Lexicon.saidBy(word)[0][0]];
          return h('li', { class: line ? 'heard' : '' }, h('img', { src: portrait(id), alt: line ? T.words.heard(T.people[id].name) : '', width: 300, height: 300, loading: 'lazy' }),
            h('p', {}, h('b', {}, word), means, from(whence), line && h('q', {}, line)));
        })),
      ],
    };
  },
  visit: () => {
    const id = visited;
    const wins = Progress.winsWith(id);
    const { name, about, place } = T.people[id];
    const set = (change) => { saveSettings(change); render(); };
    const used = (on) => (on ? ` (${T.map.used})` : '');
    return {
      title: place,
      body: [
        part(`sight${seasonOf(new Date()).snow ? ' snowing' : ''}`, h('img', { src: `images/places/${id}-mic.webp`, alt: '', width: 420, height: 220 }), h('img', { class: 'host', src: portrait(id), alt: '', width: 300, height: 300 }), h('img', { class: 'verso', src: backImage(id), alt: '', width: 320, height: 520 })),
        h('p', {}, T.region.places[id]),
        button(signed('carte', T.region.more), () => { toured = id; readIn('region'); }, 'plaque'),
        h('p', {}, h('b', {}, name), `. ${about}`),
        h('p', { class: 'soft' }, Progress.hasPlace(id) ? T.map.yours : [Progress.hasBack(id) && `${T.map.onlyBack} `, T.map.locked(Progress.NEEDED - wins, name)].filter(Boolean).join('')),
        Progress.hasPlace(id) && button(signed('carte', T.stories.of(name)), () => over('story'), 'plaque'),
        Progress.hasBack(id) && button(signed('play', T.map.back + used(Progress.currentBack() === id)), () => set({ back: id }), 'plaque'),
        Progress.hasPlace(id) && (Progress.currentPlace() === id ? button(signed('home', T.map.inside), () => set({ place: null }), 'plaque') : button(signed('stool', T.map.table), () => set({ place: id }), 'plaque')),
      ],
      end: [button(signed('back', T.close), () => open(null), 'quiet away'), button(signed('play', T.map.playHere), () => { saveSettings({ partner: id }); go('chest'); }, 'red')],
    };
  },
  records: () => {
    const has = { records: 'raboj/prima', tally: 'icons/raboj', habits: 'setari/indicii' };
    return { ...results[leaf](), top: tabs(T.records.title, has, { records: T.records.title, tally: T.raboj.title, habits: T.habits.title }, leaf, (id) => { leaf = id; problem = null; }) };
  },
  wipe: () => ({
    title: T.records.wipe,
    body: [h('p', {}, T.records.wipeSure), h('p', { class: 'soft' }, T.records.wipeNote), part('row', button(signed('keep', T.records.save), saveFile, 'plaque'))],
    end: [button(signed('back', T.close), () => open(null), 'quiet away'), button(signed('restart', T.records.wipeAll), () => { play?.stop(); play = null; wipe(); location.reload(); }, 'red')],
  }),
  replace: () => ({
    title: T.records.load,
    body: [h('p', {}, T.records.sure)],
    end: [button(signed('back', T.close), () => open(null), 'quiet away'), button(signed('take', T.records.replace), () => { Progress.restore(unpacked); location.reload(); }, 'red')],
  }),
  about: () => ({
    title: T.about,
    body: [
      h('p', {}, T.author),
      part('links', button([aboutSign('oi', 'harta'), T.region.title], () => readIn('region'), 'plaque small'), button([aboutSign('vorba', 'setari'), T.words.title], () => readIn('lexicon'), 'plaque small'), toThePack(), button([aboutSign('noroc', 'icons'), T.note.title], () => over('note'), 'plaque small'), button([aboutSign('indicii', 'setari'), T.news.title], () => over('news'), 'plaque small'),
        [['indicator', T.profile, PROFILE], ['scule', T.source, REPOSITORY], ['litere-plumb', T.oldFontLink, 'https://www.dafont.com/arhaic-romanesc.font']].map(([sign, label, href]) => h('a', { class: 'btn plaque small', href, target: '_blank', rel: 'noopener' }, aboutSign(sign), label))),
      h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
      part('fact', aboutSign('lacat'), h('p', {}, T.privacy)),
      part('fact', aboutSign('pergament'), h('p', {}, T.license)),
      h('h3', {}, T.thanks),
      h('dl', { class: 'credits' }, T.credits.map(([what, whence]) => [h('dt', {}, what), h('dd', {}, whence)])),
      h('p', { class: 'soft', onclick: () => {
        if (!Dev.knock()) return;
        render();
        // Not at once: whoever is still tapping would land on it.
        if (Dev.isDev()) setTimeout(() => document.querySelector('.to-dev')?.scrollIntoView({ block: 'end', behavior: still() ? 'auto' : 'smooth' }), 800);
        notice({ picture: 'images/setari/ecran.webp', title: T.dev.title, text: Dev.isDev() ? T.dev.on : T.dev.off, ms: 1800, reply: true, say });
      } }, T.version(APP_VERSION, APP_MONTH)),
      newer(),
      part('row to-history', button(signed('news', T.history.title), () => over('history'), 'plaque small')),
      Dev.isDev() && part('row to-dev', button(signed('dev', T.dev.title), () => over('dev'), 'plaque small')),
    ],
  }),
  // Not found by accident: see js/dev.js.
  dev: () => ({
    title: T.dev.title,
    body: [
      h('p', {}, T.dev.text),
      Dev.devSwitches(acorn, () => render()),
      part('row', button(signed('restart', T.dev.restart), () => location.reload(), 'plaque small'), button(signed('back', T.dev.stop), () => { Dev.setDev(false); open(null); }, 'plaque small')),
      h('pre', { class: 'report', tabindex: 0 }),
    ],
    end: [button(signed('back', T.close), () => open(null), 'quiet away'), button(signed('news', T.dev.copy), async () => {
      const text = await Dev.report();
      const copied = await navigator.clipboard?.writeText(text).then(() => true, () => false);
      const place = document.querySelector('.report');
      if (place) { place.textContent = text; place.scrollIntoView({ block: 'nearest' }); }
      notice({ picture: 'images/icons/carte.webp', title: T.dev.title, text: copied ? T.dev.copied : T.dev.byHand, ms: 2500, reply: true, say });
    }, 'red')],
  }),
  news: () => ({
    title: T.news.title,
    body: [T.news.parts.map(([sign, title, text]) => part('fact note', signOf(sign), h('div', {}, h('h3', {}, title), h('p', {}, text))))],
    end: [button(signed('back', T.close), () => { saveSettings({ news: T.news.version }); open(null); }, 'red')],
  }),
  // Every version, under the day it came.
  history: () => {
    const days = [...new Set(CHANGES.map(([, day]) => day))];
    return {
      title: T.history.title,
      body: [h('p', { class: 'soft' }, T.history.note), days.map((day) => h('section', { class: 'changes' }, h('h3', {}, T.history.day(day)),
        h('dl', {}, CHANGES.filter(([, date]) => date === day).map(([version, , ro, en]) => [h('dt', {}, version), h('dd', {}, language === 'ro' ? ro : en)]))))],
      end: [button(signed('back', T.close), () => open(null), 'quiet away')],
    };
  },
  // Somebody else's game, before sitting down to it.
  given: () => {
    const kind = KINDS[sent.id];
    const { rules, name } = T.games[sent.id];
    const others = sent.people.filter(Boolean);
    return {
      title: name,
      body: [
        part('faces', others.map((who) => h('img', { src: portrait(who), alt: '', width: 300, height: 300 }))),
        h('p', {}, T.daily.with(others.map((who) => T.people[who].name))),
        h('p', { class: 'label' }, [T.setup.levels[sent.level], ...[...kind.main, ...kind.house].filter((rule) => rule !== 'players' && (kind.main.includes(rule) || sent.options[rule] !== kind.Rules.DEFAULTS[rule])).map((rule) => (sent.options[rule] === true ? rules[rule].label : `${rules[rule].label}: ${rules[rule].values[sent.options[rule]]}`))].join(' · ')),
        h('p', { class: 'soft' }, T.sent.note),
      ],
      end: [button(signed('back', T.close), () => open(null), 'quiet away'), button(signed('play', T.daily.play), playSent, 'red')],
    };
  },
  note: () => ({
    title: T.note.title,
    body: [
      T.note.parts.map(([sign, title, text]) => part('fact note', aboutSign(sign, ['boabe', 'sticla', 'talmaci'].includes(sign) ? 'raboj' : 'harta'), h('div', {}, h('h3', {}, title), h('p', {}, text)))),
      h('img', { class: 'divider', src: 'images/harta/ornament.webp', alt: '', draggable: 'false' }),
      h('p', {}, T.note.mistake),
      part('row', h('a', { class: 'btn plaque write', href: `${REPOSITORY}/issues`, target: '_blank', rel: 'noopener' }, aboutSign('indicator'), T.note.write)),
    ],
  }),
  install: () => ({ title: T.install, body: [h('p', {}, T.installApple)] }),
  tabs: () => ({ title: T.update, body: [h('p', {}, T.otherTab)] }),
};

// Hans looks at a finished round. It takes him a moment. What he finds is also
// kept, for the end of the game and for "Cum joci tu".
let thought = { key: null, found: null, done: false };
// The same round may have been played more than once.
const roundKey = (state, real = !game?.trial) => `${state.seed}.${state.dealNo}${!real ? `.${state.tricks.flatMap((t) => t.cards.map((p) => p.card)).join('')}` : ''}`;
// real: it was played for good, whatever is on the table by now. False if there
// was nothing to choose.
function think(state, real = !game?.lesson && !game?.trial) {
  const key = roundKey(state, real || !game?.trial);
  if (thought.key === key) return true;
  if (!ownCards(state).length) return false; // a game he has no eye for, or all laid down at once
  const mine = { key, found: null, done: false };
  thought = mine;
  turningPoint(state).then((found) => {
    Object.assign(mine, { found, done: true });
    if (real) {
      Habits.noteSlip(key, found && slipOf(found, state.game), today(), state.game);
      keep(state, found ? { at: found.at, card: found.card ?? null, instead: found.instead, loss: found.loss, whose: found.whose } : { loss: 0 });
    }
    if (thought === mine && dialog === 'review') render();
  });
  return true;
}
// With the game it belongs to, which may be over or waiting by now.
function keep(state, note) {
  const add = (rounds = []) => (rounds.some(({ deal }) => deal === state.dealNo) ? rounds : [...rounds, { deal: state.dealNo, ...note }].sort((a, b) => a.deal - b.deal));
  const its = (one) => one && !one.trial && !one.lesson && one.state.game === state.game && one.state.seed === state.seed && one.state.dealNo >= state.dealNo;
  if (its(held)) held = { ...held, hans: add(held.hans) };
  else if (its(game)) {
    game = { ...game, hans: add(game.hans) };
    if (game.slot && game.state.phase !== 'over') save(game.slot, game);
  } else if (ending?.game === state.game && ending.hans.match === state.seed) {
    ending.hans = { ...ending.hans, rounds: add(ending.hans.rounds), waits: false };
    if (Raboj.spotless(ending.hans.rounds)) notched(Raboj.carve('curat'));
    if (screen === 'end') render();
  }
}
const hansQuote = (face, ...said) => part('quote', h('img', { src: portrait('hans', face), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people.hans.name), said));
// What he makes of the whole game, in a few words. The rest is a tap away.
function hansAtEnd() {
  const { game: id, won, hans: { rounds, lies, names, waits } } = ending;
  const says = T.hans;
  if (!lies && !rounds.length && !waits) return null;
  let text = says.looking;
  let face = 'normal';
  let more = false;
  if (lies) {
    text = says.lies(lies, names);
    if (lies.impossible) face = 'banuitor';
    more = lies.list.length > 0;
  } else if (!waits) {
    const { rounds: n, clean, worst } = sumUp(rounds);
    face = worst ? 'banuitor' : 'vesel';
    text = !worst ? says.clean(won) : [n > 1 && says.rounds(n, clean, id), id === 'douazecisiunu' ? says.worst21(says.at21(worst), worst.deal) : says.worst(worst, n === 1)].filter(Boolean).join(' ');
    more = !!worst;
  }
  const { sat } = ending;
  if (sat && !waits) text = `${says.sat[sat.role][sat.n]} ${text}`;
  return part('hans-says', hansQuote(face, h('span', { role: 'status' }, text)), more && button(signed('carti', says.more[id]), () => open('hans'), 'plaque small'));
}
function hansSays(state) {
  if (!think(state)) return null;
  const { found, done } = thought;
  return h('div', { class: 'quote', role: 'status' }, h('img', { src: portrait('hans', found ? 'banuitor' : done ? 'vesel' : 'normal'), alt: '', width: 300, height: 300 }),
    h('p', {}, h('b', {}, T.people.hans.name), h('span', {}, !done ? T.review.thinking : found ? `${T.review.at(found.at + 1)} ${T.review.instead(found.instead)} ${T.review.why(found.loss, state.game, found.whose)}` : T.review.fine)));
}

// After a round that went the wrong way: the trick that did the most harm.
function costly(state) {
  const [us, ...others] = state.summary.change;
  if (!['cruce', 'saizecisase'].includes(state.game) || us >= Math.max(...others)) return null;
  const sum = ({ cards }) => cards.reduce((n, { card }) => n + pointsOf(card), 0);
  const lost = state.tricks.filter(({ winner }) => KINDS[state.game].Rules.teamOf(winner, game.people.length) !== 0);
  const worst = lost.reduce((a, b) => (!a || sum(b) > sum(a) ? b : a), null);
  if (!worst || sum(worst) < 10) return null;
  return part('costly', h('p', {}, T.round.costly(sum(worst))), part('samples signs', worst.cards.map(({ card }) => part('card', cardFace(card)))));
}

// What's looked at in "Cum joci tu": which game, weeks or months, and one of them.
let pack = { leaf: 'carti', order: [...IN_ORDER], down: false, at: null, back: false, deck: null }; // as it was left
const packFrench = () => (pack.deck ? pack.deck === 'franceze' : isFrench());
const packName = (card) => (card === 'popa' ? T.popa : nameIn(T, card, packFrench()));
const toThePack = (kind = 'plaque small') => button([h('img', { class: 'sign-of', src: 'images/things/cutie.webp', alt: '', draggable: 'false' }), h('span', {}, T.pack.title)], () => over('pack'), kind);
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

// What's been won is only here, so now and then that's said.
const KEEP_EACH = 25;
function remindToSave() {
  const played = gamesPlayed();
  if (played - getSettings().kept < KEEP_EACH) return;
  saveSettings({ kept: played });
  notice({ picture: 'images/icons/raboj.webp', title: T.records.keep, text: T.records.keepNote, ms: 9000, say, onclick: saveFile });
}

function saveFile() {
  saveSettings({ kept: gamesPlayed() });
  const url = URL.createObjectURL(new Blob([Progress.packUp()], { type: 'application/json' }));
  h('a', { href: url, download: 'ghinda.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function chooseFile() {
  const input = h('input', { type: 'file', accept: '.json,application/json' });
  input.onchange = async () => {
    unpacked = Progress.unpack(await input.files[0].text());
    problem = unpacked ? null : T.records.bad;
    if (unpacked) over('replace'); else render();
  };
  input.click();
}

// The table stands wherever it was put: indoors, or in one of the places won.
function dress() {
  const el = document.querySelector('.screen.play');
  if (!el) return;
  const fairground = atFair();
  const place = fairground ? null : Progress.currentPlace();
  el.classList.toggle('placed', !!place || fairground);
  el.classList.toggle('fairground', fairground);
  el.classList.toggle('snowing', !!place && seasonOf(new Date()).snow);
  // The small picture is there at once and without a connection.
  const picture = (which) => (fairground ? `url('${new URL('images/targ/priveliste.webp', document.baseURI)}')` : place ? `url('${new URL(`images/places/${place}-${which}.webp`, document.baseURI)}')` : 'none');
  el.style.setProperty('--place', picture(seasonOf(new Date()).name));
  el.style.setProperty('--soon', picture('mic'));
  lookOutside(el, place);
}

// A line of somebody's, with what it means under it if it's in their own language.
function inTongue(id, line) {
  const { text, means, hidden, lang } = spoken(id, line);
  if (hidden) {
    const el = h('span', {}, h('button', { type: 'button', class: 'sealed', onclick: () => { el.replaceChildren(h('span', { lang: lang ?? null }, text), h('small', { class: 'means', role: 'status' }, hidden)); explained(); } }, h('span', { lang: lang ?? null }, text)));
    return el;
  }
  return h('span', {}, h('span', { lang: lang ?? null }, text), means && h('small', { class: 'means' }, means));
}

// For screen readers: what changed by itself, or as a result. The element is
// always there and only its text changes, or it wouldn't be read out.
function say(text) { document.getElementById('said').textContent = text; }

// What the screen under a dialog was made from.
let beneath = '';
const snapshot = () => `${isFull()} ${JSON.stringify(everything())}`;

// Pictures in a dialog are drawn together with it if they're here, and fade in
// if they aren't yet.
function comeIn(el) {
  el.querySelectorAll('img').forEach((img) => {
    img.decoding = 'sync';
    if (img.complete) return;
    img.classList.add('late');
    const here = () => img.classList.replace('late', 'here');
    img.addEventListener('load', here, { once: true });
    img.addEventListener('error', here, { once: true });
  });
}

// Three places for a dialog: the one that's open, the one waiting under it and
// the one that was closed and fades away, out of everybody's reach. Nothing is moved from one to the other, which would
// have all of it drawn again: the places change their names instead.
const place = (id) => document.getElementById(id);
function call(el, id) {
  el.id = id;
  el.inert = id !== 'overlay';
  if (el.inert) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
}
// What waits beneath: { dialog, made: from what was saved then }.
let lower = null;
// These say the same when somebody comes back to them, unless something was saved.
const KEEP = ['about', 'pack', 'settings', 'records', 'map', 'help', 'note'];
function lieUnder() {
  const [old, free] = [place('overlay'), place('beneath')];
  free.replaceChildren();
  call(old, 'beneath');
  call(free, 'overlay');
  lower = { dialog: shown, made: snapshot() };
}
// The open one goes, and what's under it is left. True if that's just what's wanted.
function letGo() {
  const [old, under_, free] = [place('overlay'), place('beneath'), place('parting')];
  if (!old.firstElementChild) return false;
  free.replaceChildren();
  call(old, 'parting');
  call(under_, 'overlay');
  call(free, 'beneath');
  const gone = old.firstElementChild;
  old.classList.toggle('onto', !!dialog);
  // Its own fading, not that of something in it.
  const done = (e) => {
    if (e.target !== old) return;
    old.removeEventListener('animationend', done);
    if (old.firstElementChild === gone && old.id === 'parting') old.replaceChildren();
  };
  old.addEventListener('animationend', done);
  const ready = !!dialog && lower?.dialog === dialog && KEEP.includes(dialog) && lower.made === snapshot();
  if (!dialog) under_.replaceChildren();
  return ready;
}

// A dialog is drawn anew after each choice, and an acorn would be on the other
// side at once, so it's slid over from where it was.
const switches = (el) => new Map([...el.querySelectorAll('.acorn')].map((one) => [one.textContent, one.getAttribute('aria-checked')]));
function slideOver(el, was) {
  el.querySelectorAll('.acorn').forEach((one) => {
    const now = one.getAttribute('aria-checked');
    if ((was.get(one.textContent) ?? now) === now || still()) return;
    const ends = [{ translate: '0 0' }, { translate: '54px 0' }];
    one.querySelector('i').animate(now === 'true' ? ends : ends.reverse(), { duration: 180, easing: 'ease-out', pseudoElement: '::before' });
  });
}
// The red ribbon goes over from the leaf that was open.
function ribbon(tab, from) {
  const to = tab?.getBoundingClientRect();
  if (!to || still() || Math.abs(to.top - from.top) > 12) return;
  const zoom = to.width / tab.offsetWidth || 1;
  const red = h('i', { class: 'ribbon', 'aria-hidden': 'true' });
  tab.append(red);
  tab.classList.add('ribboned');
  red.animate([{ translate: `${(from.left - to.left) / zoom}px 0`, width: `${from.width / zoom}px` }, { translate: '0 0', width: `${to.width / zoom}px` }], { duration: 200, easing: 'ease-out' })
    .onfinish = () => { red.remove(); tab.classList.remove('ribboned'); };
}

// The words go with the cards: which pack, and whether Popa is on the table.
let worn = '';
function wear() {
  const now = `${isFrench()} ${chosen === 'popa'}`;
  if (now === worn) return;
  worn = now;
  wearWords(T, isFrench(), chosen === 'popa');
}

// Next to the version: is there a newer one? It's looked for by itself too, but
// only when the game is opened or somebody comes back to the cover.
let looking = null; // null | 'looking' | 'ready' | 'none' | 'failed', or how much of it has come
const switchNow = async () => { if (!await Updates.switchToUpdate()) open('tabs'); };
function newer() {
  if (!Updates.canLook()) return null;
  if (shown !== 'about' && typeof looking !== 'number' && looking !== 'looking') looking = null;
  const row = part('row newer');
  const show = () => {
    const ready = looking === 'ready' || Updates.updateReady();
    const busy = !ready && (looking === 'looking' || typeof looking === 'number');
    const told = ready ? T.look.ready : typeof looking === 'number' ? T.look.coming(Math.round(looking * 100)) : looking ? T.look[looking] : '';
    row.replaceChildren(...[
      told && h('p', { class: 'soft', role: 'status' }, told),
      !busy && (ready ? button(signed('talanga', T.update), switchNow, 'plaque small') : button(signed('talanga', T.look.up), look, 'plaque small')),
    ].filter(Boolean));
  };
  const step = (now) => { looking = now; showNewer(); document.querySelector('#overlay .to-history')?.scrollIntoView({ block: 'end' }); };
  const look = async () => { step('looking'); step(await Updates.lookNow(step)); };
  showNewer = show;
  show();
  return row;
}
let showNewer = () => {};

// What's told about the card that's held close.
function aboutCard() {
  const says = T.pack;
  const verso = pack.at.startsWith('verso-');
  const [name, text] = verso ? [says.backOf(T.people[pack.at.slice(6)].place), null] : packFrench() && pack.at !== 'popa' ? says.french.who[pack.at] ?? [null, rankOf(pack.at) === 'as' ? says.french.as : says.pips] : says.who[pack.at] ?? (rankOf(pack.at) === '4' ? says.king : [null, says.pips]);
  const uses = !verso && usesOf(pack.at);
  const rank = !verso && uses && rankOf(pack.at);
  return {
    title: verso ? name : packName(pack.at),
    about: part('about-card',
      !verso && name && h('h3', {}, name), text && h('p', {}, text),
      uses && h('dl', { class: 'uses' }, [
        ['cruce', says.points(uses.points)],
        ['septic', rank === '7' ? says.septic.cuts : rank === '8' ? says.septic.eight : uses.septic ? says.septic.point : says.septic.none],
        ['american', says.american[rank] ?? says.american.other],
        ['twentyOne', says.points(uses.twentyOne)],
        ['minti', says.claims(uses.claim)],
        ['popa', says.inPopa[uses.popa]],
      ].map(([id, what]) => [h('dt', {}, says.uses[id]), h('dd', {}, what)]))),
  };
}

// A card taken out of the pack comes up from its place, and goes back there.
// Returns what to do once both dialogs are there.
function liftCard(from, to) {
  if (from === 'pack' && to === 'one') return (overlay) => fly(place('beneath').querySelector(`[data-card="${pack.at}"] .card`), overlay.querySelector('.stage'), true);
  if (from === 'one' && to === 'pack') return (overlay) => fly(place('parting').querySelector('.stage'), overlay.querySelector(`[data-card="${pack.at}"] .card`), false);
  return null;
}

// fresh: something else is shown in the same place, so start at its top.
function render(fresh = false) {
  wear();
  const app = document.getElementById('app');
  let overlay = place('overlay');
  const focused = document.activeElement?.textContent;
  if (dialog && !shown) opener = focused;
  const kept = app.querySelector('.scroll')?.scrollTop ?? 0;
  // A lock that's on the table stays as it is under a dialog.
  // So does any other, unless something that was saved has changed: making it anew
  // for every dialog could be seen, one picture after another.
  const opening = dialog && !shown;
  const unchanged = screen === seen && (opening || ((dialog || shown) && snapshot() === beneath));
  const still = (screen === 'locks' && seen === 'locks') || (unchanged && screen !== 'play');
  if (opening || !still) beneath = snapshot();
  if (opening) hushHere(); // it would lie over the dialog's title
  if (!still && (screen !== 'play' || seen !== 'play' || !app.contains(play.el))) {
    app.replaceChildren(h('div', { class: `screen ${screen}`, tabindex: -1 }, screens[screen]()));
    dress();
    if (seen === screen && app.querySelector('.scroll')) app.querySelector('.scroll').scrollTop = kept;
  }
  document.documentElement.classList.toggle('old', getSettings().old);
  applyLight();
  document.documentElement.dataset.letters = getSettings().letters;
  document.documentElement.dataset.cards = getSettings().cards;
  document.documentElement.dataset.light = lightOf(new Date());
  app.inert = !!dialog;
  if (dialog) {
    // The same dialog drawn again, after a choice: stay where the reader was.
    const swap = shown && dialog !== shown;
    const above = swap && under.at(-1) === shown; // or else it's what was under the other, or takes its place
    const flight = swap && liftCard(shown, dialog);
    let ready = false;
    let again = false;
    if (swap) {
      if (above) lieUnder(); else { again = lower?.dialog === dialog; ready = letGo(); lower = null; }
      overlay = place('overlay');
    } else if (!shown) place('parting').replaceChildren();
    const settled = dialog === shown || (swap && !above); // it doesn't come in: it was there all along
    if (!ready) {
    const at = (dialog === shown && !fresh) || again ? overlay.querySelector('.scroll').scrollTop : 0;
    const { title, leaves, top = leaves && tabs(...leaves), body = [], end = [button(signed('back', T.close), () => open(null), 'red')] } = dialogs[dialog]();
    const was = dialog === shown ? switches(overlay) : null;
    const from = dialog === shown && fresh ? overlay.querySelector('.tab[aria-pressed="true"]')?.getBoundingClientRect() : null;
    overlay.replaceChildren(h('div', { class: `backdrop${dialog === shown ? '' : ' falling'}` }, framed(`for-${dialog}${settled ? ' steady' : ''}${TALL.includes(dialog) ? ' tall' : ''}`, dialog, h('div', { class: `sheet ${dialog}${dialog === shown ? ' steady' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', {}, title), top, h('div', { class: 'scroll' }, body), h('div', { class: 'row foot' }, end)))));
    comeIn(overlay);
    overlay.querySelector('.scroll').scrollTop = at;
    if (was) slideOver(overlay, was);
    if (fresh) overlay.querySelector('.scroll').classList.add('turned');
    overlay.querySelectorAll(".many > [aria-pressed='true'], .shelf > [aria-pressed='true']").forEach((one) => {
      const row = one.parentNode;
      row.scrollLeft = one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2;
      if (row.matches('.shelf')) sidesOf(row);
    });
    if (from) ribbon(overlay.querySelector('.tab[aria-pressed="true"]'), from);
    }
    if (flight) flight(overlay);
  } else { letGo(); lower = null; }
  makeRoom();
  hangRopes();
  const closed = shown && !dialog;
  if (dialog && dialog !== shown) Dev.opened(dialog, overlay);
  const same = screen === seen;
  if (!same) { arrived = arrive(app.firstElementChild); Dev.opened(screen, app, arrived); }
  if (screen !== 'chest') { room?.leave(); room = null; }
  if (screen !== 'locks') { board?.stop(); board = null; }
  rustle(fresh);
  shown = dialog;
  seen = screen;
  // Redrawing replaces the button that was just used, so hand the focus on.
  const buttons = [...(dialog ? overlay : app).querySelectorAll('button, a')];
  const wanted = closed ? opener : focused;
  const next = (same || dialog) && wanted && buttons.find((b) => b.textContent === wanted);
  (next || (dialog ? buttons.at(-1) : document.querySelector('.screen'))).focus({ preventScroll: true });
  keepAwake(screen === 'play' && !dialog ? 5 : 0);
  setMusic(tuneNow());
  if (screen !== 'play' && document.readyState === 'complete') warmUp();
  navigation.refresh();
}

// What somebody left on the edge of a dialog, or of the result.
const LEFT = { about: ['palarie-neagra', 'pipa'], records: ['raboj', 'pisica-spate'], hint: ['tablita'], won: ['sticla', 'pahare'], lost: ['sticla', 'cana'], feast: ['sticla', 'pahare', 'stergar'] };
// These come over the edge too: a brim, a tail, a towel.
const OVER = { 'palarie-paie': 'palarie-paie-fata', 'palarie-neagra': 'palarie-neagra-fata', 'pisica-spate': 'pisica-spate', stergar: 'stergar' };
// At the table it's the hat of somebody who's playing.
const HATS = { vasile: 'palarie-paie', aron: 'palarie-neagra' };
const leftOn = (id) => (['pause', 'round'].includes(id) ? [HATS[game.people.find((person) => HATS[person])]].filter(Boolean) : LEFT[id] ?? []);
function framed(cls, what, paper) {
  const names = leftOn(what);
  return h('div', { class: `frame ${cls}` }, names.filter((name) => OVER[name] !== name).map((name) => prop(name)), paper,
    names.filter((name) => OVER[name]).map((name) => prop(OVER[name], name)));
}
// Only where there's room above the edge.
function makeRoom() {
  document.querySelectorAll('.frame').forEach((frame) => frame.classList.toggle('bare', frame.getBoundingClientRect().top < 86));
}
addEventListener('resize', makeRoom);

// Everything on paper sounds like it: a page turned as it opens, or put away.
// A result has a sound of its own, and so has a drawer.
const PAGES = ['locks', 'origin', 'looks', 'targ', 'sezatoare'];
function rustle(fresh) {
  if (dialog !== shown) {
    if (dialog === 'round') return;
    if (shown !== 'round' || dialog) playSound(dialog ? 'page' : 'leaf');
  } else if (fresh) playSound('fila');
  else if (screen !== seen) {
    if (PAGES.includes(screen)) playSound('page');
    else if (screen === 'chest' && seen === 'cover' || screen === 'cover' && seen === 'chest') playSound('door');
    else if (screen === 'chest' && [...PAGES, 'setup'].includes(seen)) playSound('leaf');
  }
}

// A screen is shown whole, once its pictures are here, and not piece by piece.
// Whoever waits longer sees the acorn; after that it's shown as it is.
const PATIENCE = 6000;
let arrived = Promise.resolve();
async function arrive(el) {
  if (!el) return;
  el.classList.add('coming');
  const paint = [el, ...el.querySelectorAll('h2, .paper, .drawers, .btn')].flatMap((one) => {
    const { backgroundImage, borderImageSource } = getComputedStyle(one);
    return `${backgroundImage} ${borderImageSource}`.match(/url\("[^"]+"\)/g) ?? [];
  });
  const files = new Set([...paint.map((url) => url.slice(5, -2)), ...[...el.querySelectorAll('img')].map((img) => img.src)]);
  if (screen === 'play') KINDS[chosen].deck.forEach((card) => files.add(pictureOf(card)));
  const loaded = [...files].map((src) => { const img = new Image(); img.src = src; return img.decode().catch(() => {}); });
  await Promise.race([Promise.all(loaded), new Promise((done) => { setTimeout(done, PATIENCE); })]);
  el.classList.replace('coming', 'came');
}

const warmUp = () => warm([
  ...(screen === 'origin' || screen === 'looks' ? [true, false].flatMap((french) => [pictureOf('verde-3', french), pictureOf('rosu-2', french), signImage('rosu', french)]) : []),
  ...(screen === 'cover' ? [`images/room-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp`, 'images/grinda.webp', 'images/hartie.webp', 'images/chest/capac.webp', 'images/chest/picioare.webp', ...DRAWERS.map((id, i) => `images/chest/sertar-${i + 1}.webp`)] : []),
  ...(['chest', 'setup'].includes(screen) ? [backImage(Progress.currentBack()), ...KINDS[chosen].deck.map((card) => pictureOf(card))] : []),
]);
addEventListener('load', fetchFirstSounds);

// The map lies on the chest, so going to one is going to both.
function go(next) {
  if (next === 'map') atlas = 'map';
  if (next === 'cover') Updates.lookForUpdate();
  screen = next === 'map' ? 'chest' : next;
  dialog = next === 'map' ? 'map' : null;
  under = [];
  render();
}
// Closing goes back to the dialog beneath, if there was one.
function open(next) {
  dialog = next ?? under.pop() ?? null;
  if (dialog) play?.pause();
  render();
  if (!dialog) { play?.resume(); document.querySelector('.cutie.opened')?.classList.remove('opened'); }
}
function closeAll() { under = []; dialog = null; render(); document.querySelector('.cutie.opened')?.classList.remove('opened'); play?.free(); }
function over(next) { under.push(dialog); dialog = next; render(); }
// Places and words are leaves of the map, wherever they're opened from. Only
// during a game are the words by themselves.
function readIn(leaf) {
  if (screen === 'play') { over(leaf); return; }
  atlas = leaf;
  const at = under.indexOf('map');
  if (dialog !== 'map' && at < 0) { over('map'); return; }
  if (at >= 0) under.length = at;
  dialog = 'map';
  render(true);
}
function pause() {
  shared = null;
  if (screen !== 'play' || dialog === 'pause' || (dialog && dialog !== 'round')) return;
  if (dialog) over('pause'); else open('pause');
}

const navigation = createNavigation({
  where: () => ({ screen, dialog }),
  act: (action) => {
    if (action === 'pause') pause();
    else if (['cover', 'chest', 'map', 'setup'].includes(action)) go(action);
    else open(null);
  },
  Watcher: Dev.without('istoric') ? null : backWatcher(),
});

document.documentElement.lang = language;
document.documentElement.dataset.version = APP_VERSION; // for errors.js
window.addEventListener('app-broken', () => { play?.stop(); keepAwake(0); setMusic(null); });
preventAccidents();
watchTouches();
startFullscreen(() => { if (dialog === 'settings' || screen === 'cover') render(); });
startAudio();
Dev.startDev(fetchedSoFar);
// Android takes the drawn pages away from an app that isn't looked at, and all of
// them are drawn again when its bars come over the game. What can be seen goes
// first then, and a dialog hidden under another one only after it.
let drawnAgain;
const list = document.documentElement.classList;
function seenAgain() {
  clearTimeout(drawnAgain);
  drawnAgain = setTimeout(() => { if (!document.hidden && document.hasFocus()) list.remove('unseen'); }, 700);
}
function drawLess() {
  clearTimeout(drawnAgain);
  list.add('unseen');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) drawLess(); else seenAgain(); });
addEventListener('blur', drawLess);
addEventListener('focus', seenAgain);
watchPresses();
addEventListener('pointerdown', () => { if (list.contains('unseen')) seenAgain(); }, { capture: true, passive: true });
addEventListener('resize', () => { drawLess(); seenAgain(); });
// Not on 'blur', which also fires for a select, the developer tools or a
// click on another window.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!dialog) pause(); } else if (screen === 'cover') Updates.lookForUpdate();
});
startKeys({
  where: () => ({ screen, dialog }),
  act: {
    m: () => { saveSettings({ muted: !getSettings().muted }); updateSound(); notice({ picture: 'images/setari/fara.webp', title: T.keys.sound, text: getSettings().muted ? T.keys.off : T.keys.on, ms: 1600, reply: true, say }); if (dialog) render(); },
    f: () => { if (canGoFull()) setFull(!isFull()); },
    '?': () => { if (dialog === 'keys') open(null); else if (dialog) over('keys'); else open('keys'); },
  },
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  e.preventDefault(); // or a keyboard on Android would go back twice
  if (dialog && dialog !== 'round') open(null); else if (screen === 'play') pause(); else if (screen !== 'cover') go(backAction({ screen, dialog: null }));
});
window.addEventListener('resize', () => play?.redraw());
await boot(() => { if (seen === 'cover' && screen === 'cover' && !dialog) render(); });
// Somebody was sent a game of the day. It's taken out of the address, so a
// reload doesn't open it again.
const asked = new URLSearchParams(location.search);
const [day, code] = [asked.get('zi'), asked.get('joc')];
if (day !== null || code !== null) {
  history.replaceState(history.state, '', location.pathname);
  if (day && isDay(day) && day <= today()) { dailyDay = day; dialog = 'daily'; }
  sent = code && decode(code);
  if (sent) dialog = 'given';
}
render();
