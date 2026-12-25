// main.js
// Screens and dialogs. A game itself runs in play.js, the words are in text.js.

import { APP_VERSION } from './version.js';
import { T, language } from './text.js';
import { addRecord, getOptions, getRecord, getSettings, load, save, saveOptions, saveSettings } from './settings.js';
import { DRAWERS, KINDS } from './kinds.js';
import { IDS, LEVELS } from './ai/characters.js';
import { backImage, button, cardBack, cardFace, corn, h, link, prop, signed, stands } from './dom.js';
import * as Progress from './progress.js';
import { portrait, createSpeech, faceFor } from './speech.js';
import { startPlay, signsOn, tapsNow } from './play.js';
import { preload, warm } from './ui/table.js';
import { backAction, createNavigation } from './navigation.js';
import { keepAwake, preventAccidents, watchTouches } from './phone.js';
import { regionMap } from './ui/region.js';
import { fetchFirstSounds, playSound, setMusic, startAudio, updateSound } from './audio.js';
import * as Updates from './updates.js';

const PROFILE = 'https://github.com/ivascaflavius';
const REPOSITORY = `${PROFILE}/ghinda`;

let screen = 'cover'; // cover | origin | chest | setup | play | end | map | nunta
let dialog = null; // pause | settings | help | about | install | tabs | hint | round | visit | records | replace
let under = []; // dialogs waiting beneath the one that's open
let shown = null; // the dialog on screen, which only slides in once
let seen = null; // the screen that was drawn last
let opener = null; // what to give the focus back to when the dialogs close
let chosen = Object.hasOwn(KINDS, getSettings().last) ? getSettings().last : 'cruce'; // the drawer that's open
let game = loadGame(chosen);
let play = null; // the running table
let hint = null;
let ending = null;
let visited = null; // the place that's being looked at on the map
let unpacked = null; // a file waiting for a yes
let problem = null;
let mood = null; // what somebody says about the round
const talk = createSpeech();
const WEDDING = 'game.nunta.v1';
const ORDER = Object.keys(KINDS); // of the games at the wedding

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
  saveSettings({ last: id });
  game = loadGame(id);
}

const mixed = (list) => [...list].sort(() => Math.random() - 0.5);
// guest: whoever was asked to the table. In teams they sit across from the player.
function seat(count, guest) {
  const [a, b] = mixed(IDS.filter((id) => id !== guest));
  return { 2: [null, guest], 3: [null, guest, a], 4: [null, a, guest, b] }[count];
}
function begin(id, guest, options, slot) {
  const { Rules, seats } = KINDS[id];
  game = { people: seat(seats(options), guest), guest, level: getSettings().level, slot, state: Rules.create(options, Math.floor(Math.random() * 2 ** 32)) };
  save(slot, game);
  startTable();
}
function newGame() {
  begin(chosen, getSettings().partner, { ...KINDS[chosen].Rules.DEFAULTS, ...getOptions(chosen) }, placeOf(chosen));
}

// At the wedding: one short game of each, with somebody else every time.
const atWedding = () => game?.slot === WEDDING;
function weddingGame() {
  let party = Progress.getWedding();
  if (!party || party.at >= ORDER.length) {
    party = { at: 0, won: 0, guests: mixed(IDS) };
    Progress.setWedding(party);
  }
  chosen = ORDER[party.at];
  game = loadGame(chosen, WEDDING);
  if (game) { startTable(); return; }
  const kind = KINDS[chosen];
  begin(chosen, party.guests[party.at % IDS.length], { ...kind.Rules.DEFAULTS, ...kind.short }, WEDDING);
}
// Back among the drawers, where the wedding's game isn't one of them.
function leaveTable(to) {
  play?.stop();
  play = null;
  if (atWedding()) choose(getSettings().last in KINDS ? getSettings().last : 'cruce');
  go(to);
}

function startTable() {
  play?.stop();
  mood = null;
  const { slot } = game;
  preload(KINDS[chosen].deck, game.people.slice(1));
  play = startPlay(game, {
    onChange(state) {
      if (state.dealNo !== game.state.dealNo) nextTune();
      game = { ...game, state };
      save(slot, state.phase === 'over' ? null : game);
    },
    onPause: pause,
    onHint(id) { hint = id; open('hint'); },
    onRound(state) {
      const [us, them] = state.summary.change;
      playSound(us === them ? 'chalk' : us > them ? 'good' : 'bad');
      if (!mood || mood.deal !== state.dealNo) mood = { deal: state.dealNo, ...play.afterRound() };
      noteRound(state);
      open('round');
    },
    onEnd: finish,
    say,
  });
  band = { from: 0, since: performance.now() };
  go('play');
  // Nobody deals before the cards are here.
  const table = play;
  arrived.then(() => { if (play === table) table.begin(); });
}

// Whoever was chosen plays first, then the others by turns: with a new deal,
// but only once a tune has been heard for a while.
let band = { from: 0, since: 0 };
const TURN = 45000;
function tuneNow() {
  if (screen !== 'play') return null;
  if (atWedding()) return 'nunta';
  const others = [game.guest, ...game.people.filter((id) => id !== game.guest)].filter(Boolean);
  return others[band.from % others.length];
}
function nextTune() {
  if (performance.now() - band.since < TURN) return;
  band = { from: band.from + 1, since: performance.now() };
  setMusic(tuneNow());
  if (screen !== 'play' && document.readyState === 'complete') warmUp();
}

function noteRound(state) {
  if (state.game === 'cruce' && state.bidder === 0 && state.summary.kept) Progress.noteBest('bid', state.bid);
}

function finish() {
  const { state, level, people } = game;
  const { winner, score } = state;
  const { kind, sides, names } = play;
  const won = kind.won ? kind.won(state) : winner === 0;
  const party = atWedding();
  const guest = game.guest ?? people[2] ?? people[1];
  addRecord(chosen, level, won);
  Progress.noteResult(won);
  Object.entries(kind.records?.(state) ?? {}).forEach(([name, value]) => Progress.noteBest(name, value));
  const earned = won && !party && Progress.addWin(guest) ? guest : null;
  const two = people.length === 2;
  const glad = (seatNo) => (kind.glad ? kind.glad(state, seatNo) : kind.Rules.teamOf(seatNo) === winner);
  let title = won ? T.end.won(!two && !kind.solo) : T.end.lost(two || kind.solo ? names[winner] : null);
  if (kind.title && !(won && kind.won && state.loser === 0)) title = kind.title(state, names);
  ending = {
    won, level, earned, title, party, sides: kind.solo ? null : sides, score,
    standing: kind.solo ? names.map((name, i) => ({ name, value: kind.purse({ ...state, score }, i), points: score[i] })).sort((a, b) => (kind.live ? a.points - b.points : b.points - a.points)) : null,
    corn: !!kind.solo && !kind.live, letters: !!kind.live,
    lines: people.slice(1).map((id, i) => {
      const moment = glad(i + 1) ? 'castiga' : 'pierde';
      return { id, face: faceFor(moment), line: talk(id, moment, getSettings().chatter) };
    }),
  };
  play.nextDeal(); // marks it as over
  play.stop();
  play = null;
  mood = null;
  playSound(won ? 'good' : 'bad');
  if (party) {
    const now = Progress.getWedding();
    const next = { ...now, at: now.at + 1, won: now.won + (won ? 1 : 0) };
    Progress.setWedding(next);
    if (next.at >= ORDER.length) Progress.noteBest('wedding', next.won);
    choose(getSettings().last);
  } else game = null;
  go('end');
}

const part = (cls, ...children) => h('div', { class: cls }, ...children);
const toggle = (label, on, change) => {
  const el = button(label, change, 'choice');
  el.setAttribute('aria-pressed', String(on));
  return el;
};
const choices = (label, options, chosen, pick) => h('div', { class: 'choices', role: 'group', 'aria-label': label },
  h('p', { class: 'label' }, label),
  part('row', Object.entries(options).map(([id, text]) => toggle(text, String(id) === String(chosen), () => pick(id)))));

const screens = {
  cover: () => [
    h('header', { class: 'title' }, h('h1', {}, h('img', { src: 'images/cards/semn-ghinda.webp', alt: '', draggable: 'false' }), T.title), h('p', {}, T.tagline)),
    part('menu',
      game
        ? [button(`${T.resumeGame}: ${T.games[chosen].name}`, startTable, 'red'), button(T.chest.title, enter, 'plaque')]
        : button(T.deal, enter, 'red big'),
      // Only here, so an update never interrupts anything.
      Updates.updateReady() && button(T.update, async () => { if (!await Updates.switchToUpdate()) open('tabs'); }, 'plaque'),
      Updates.canInstall() && button(T.install, () => (Updates.isApple() ? open('install') : Updates.install()), 'plaque'),
      links()),
  ],

  // Asked once, on the first visit. Settings can change it.
  origin: () => part('paper wide',
    h('h2', {}, T.origin.title),
    part('scroll', h('p', { class: 'soft' }, T.origin.note),
      regionMap(IDS, (id) => ({ picture: `images/places/${id}-mic.webp`, name: T.people[id].short ?? T.people[id].place, spoken: T.people[id].place, onclick: () => { settle(id); go('chest'); } }))),
    part('row foot', button(T.origin.other, () => { settle('other'); go('chest'); }, 'plaque'))),

  chest: () => [
    h('button', { type: 'button', class: 'home', 'aria-label': T.chest.cover, title: T.chest.cover, onclick: () => go('cover') }, h('img', { src: 'images/icons/usa.webp', alt: '', width: 105, height: 132 })),
    h('h2', {}, T.chest.title),
    part('furniture', h('img', { class: 'lid', src: 'images/chest/capac.webp', alt: '', width: 1000, height: 104 }),
      stands('sticla'), stands('cana'),
      stands('pisica', (e) => { playSound('purr'); e.target.classList.remove('stirs'); void e.target.offsetWidth; e.target.classList.add('stirs'); }),
      // A pack still tied up, with Popa on top, or a game of it left lying.
      h('button', { type: 'button', class: `forgotten${loadGame('popa') ? ' left' : ''}`, 'aria-label': [T.chest.popa, loadGame('popa') && T.chest.going].filter(Boolean).join(', '), onclick: () => { playSound('card'); choose('popa'); go('setup'); } },
        loadGame('popa') ? [[0, 1, 2].map(() => cardBack()), h('img', { src: 'images/cards/popa.webp', alt: '', width: 320, height: 520 })] : h('span', { class: 'bundle' }, h('img', { src: 'images/cards/popa.webp', alt: '', width: 320, height: 520 }))),
      part('drawers', DRAWERS.map((id, i) => {
        const going = !!loadGame(id);
        return h('button', { type: 'button', class: `drawer${going ? ' going' : ''}`, onclick: () => { playSound('drawer'); choose(id); go('setup'); } },
          // One that's in use was left pulled out, with its cards in it.
          going && h('span', { class: 'inside', 'aria-hidden': 'true' }, [0, 1, 2].map(() => cardBack())),
          h('img', { class: 'front', src: `images/chest/sertar-${i + 1}.webp`, alt: '', width: 500, height: 400 }),
          h('span', { class: `plate${T.games[id].name.length > 9 ? ' long' : ''}` }, T.games[id].name),
          going && h('small', { class: 'going' }, T.chest.going));
      })),
      h('img', { class: 'feet', src: 'images/chest/picioare.webp', alt: '', width: 1000, height: 132 })),
    part('places-to-go', [
      ['harta', T.map.title, () => go('map')],
      ['raboj', T.records.title, () => { problem = null; open('records'); }],
      ['carte', T.help, () => openHelp(chosen)],
      ['cheie', T.settings, () => open('settings')],
    ].map(([sign, label, act]) => button(signed(sign, label), act, 'walnut plain'))),
  ],

  map: () => part('paper wide',
    h('h2', {}, T.map.title),
    part('scroll', h('p', { class: 'soft' }, T.map.note),
      regionMap(IDS, (id) => {
        const wins = Progress.winsWith(id);
        const { place, name } = T.people[id];
        return { picture: portrait(id), name: T.people[id].short ?? place, wins: Math.min(wins, Progress.NEEDED), of: Progress.NEEDED, won: Progress.hasPlace(id), spoken: `${place}, ${name}, ${T.map.winsSpoken(wins)}`, onclick: () => { visited = id; open('visit'); } };
      })),
    part('row foot', button(T.back, () => go('chest'), 'quiet'), (() => {
      const left = Progress.placesLeft();
      const party = Progress.getWedding();
      const on = party && party.at < ORDER.length;
      const el = button(left ? T.map.weddingLocked(left) : on ? T.map.weddingOn(party.at + 1) : T.map.wedding, () => go('nunta'), 'red');
      el.disabled = left > 0;
      return el;
    })())),

  nunta: () => {
    const party = Progress.getWedding();
    const on = party && party.at < ORDER.length ? party : null;
    const best = Progress.getBest().wedding;
    return part('paper',
      h('h2', {}, T.wedding.title),
      part('scroll', h('p', {}, T.wedding.text),
        on?.at > 0 && h('p', {}, T.wedding.score(on.won)),
        h('p', { class: 'label' }, T.wedding.next(T.games[ORDER[on?.at ?? 0]].name)),
        best > 0 && h('p', { class: 'soft' }, T.wedding.best(best))),
      part('row foot', button(T.back, () => go('map'), 'quiet'), button(on?.at > 0 ? T.wedding.go : T.wedding.start, weddingGame, 'red')));
  },

  setup: () => {
    const { partner, level } = getSettings();
    const kind = KINDS[chosen];
    const words = T.games[chosen];
    const options = { ...kind.Rules.DEFAULTS, ...getOptions(chosen) };
    const two = kind.seats(options) === 2;
    const set = (change) => { saveSettings(change); render(); };
    // The order of the choices is the one in the texts.
    const row = (name) => choices(words.rules[name].label, words.rules[name].values, options[name], (id) => {
      saveOptions(chosen, { [name]: kind.Rules.OPTIONS[name].find((v) => String(v) === id) });
      render();
    });
    const who = two ? T.setup.against : (kind.solo ? T.setup.guest : T.setup.partner);
    return part('paper',
      h('h2', {}, words.name),
      part('scroll',
        h('p', { class: 'soft' }, words.about),
        kind.main.includes('players') && row('players'),
        h('div', { class: 'choices', role: 'group', 'aria-label': who },
          h('p', { class: 'label' }, who),
          part('people', IDS.map((id) => h('button', { type: 'button', class: 'person', 'aria-pressed': String(id === partner), onclick: () => set({ partner: id }) },
            h('img', { src: portrait(id), alt: '', width: 300, height: 300 }),
            h('b', {}, T.people[id].name), h('small', {}, T.people[id].from)))),
          h('p', { class: 'soft' }, [T.people[partner].about, !two && T.setup.othersNote].filter(Boolean).join(' '))),
        choices(T.setup.level, T.setup.levels, level, (id) => set({ level: id })),
        kind.main.filter((name) => name !== 'players').map(row),
        kind.house.length > 0 && h('details', { open: houseOpen, ontoggle: (e) => { houseOpen = e.target.open; } }, h('summary', {}, T.setup.house), kind.house.map(row)),
        button(T.help, () => openHelp(chosen), 'plaque')),
      part('row foot', button(T.back, () => go('chest'), 'quiet'),
        game && button(T.resumeGame, startTable, 'plaque'),
        button(game ? T.newGame : T.setup.start, newGame, 'red')));
  },

  play: () => play.el,

  end: () => {
    const { party } = ending;
    const now = party && Progress.getWedding();
    const done = party && now.at >= ORDER.length;
    return framed(`for-end${done ? ' feast' : ''}`, done ? 'feast' : ending.won ? 'won' : 'lost', part('paper',
      h('h2', {}, done ? T.wedding.done(now.won) : ending.title),
      part('scroll',
        done && h('p', { class: 'label' }, T.wedding.result(now.won)),
        done && h('p', {}, ending.title),
        party && !done && h('p', { class: 'soft' }, `${T.wedding.game(now.at)}. ${T.wedding.score(now.won)}`),
        ending.earned && part('earned', h('img', { src: backImage(ending.earned), alt: '', width: 320, height: 520 }), h('p', {}, T.unlocked(T.people[ending.earned].place))),
        ending.standing
          ? h('ol', { class: 'standing', 'aria-label': ending.letters ? T.end.letters : T.end.standing }, ending.standing.map(({ name, value }) => h('li', {}, h('span', {}, name), h('b', {}, value, ending.corn && corn()))))
          : h('p', { class: 'final' }, ending.sides.flatMap((name, i) => [h('span', {}, name), h('b', {}, String(ending.score[i]))])),
        h('ul', { class: 'said' }, ending.lines.map(({ id, face, line }) => h('li', {}, h('img', { src: portrait(id, face), alt: '', width: 300, height: 300 }),
          h('p', {}, h('b', {}, T.people[id].name), line && h('span', {}, line))))),
        !party && h('p', { class: 'soft' }, (({ won, played }) => T.end.record(won, played, T.setup.levels[ending.level]))(getRecord(chosen, ending.level)))),
      party
        ? part('row foot', button(T.wedding.leave, () => go('map'), 'quiet'), button(done ? T.wedding.again : T.wedding.go, () => (done ? go('nunta') : weddingGame()), 'red'))
        : part('row foot', button(signed('usa', T.end.home), () => go('chest'), 'quiet'), button(signed('carti', T.end.again), newGame, 'red'))));
  },
};
let houseOpen = false;
let helped = 'cruce'; // the game that the help is about

const links = () => part('row',
  button(T.help, () => openHelp(chosen), 'quiet light'),
  button(T.settings, () => open('settings'), 'quiet light'),
  button(T.about, () => open('about'), 'quiet light'));
function openHelp(id) { helped = id; if (dialog) over('help'); else open('help'); }
function enter() { go(getSettings().from ? 'chest' : 'origin'); }
// Somebody from the same place is the first to play with.
function settle(id) { saveSettings({ from: id, ...(IDS.includes(id) ? { partner: id } : {}) }); }

const mute = () => part('row', toggle(T.mute, getSettings().muted, () => { saveSettings({ muted: !getSettings().muted }); updateSound(); render(); }));
const volumes = () => Object.entries(T.volumes).map(([id, label]) => h('label', { class: 'volume' }, h('span', {}, label), h('input', {
  type: 'range', min: 0, max: 100, step: 5, value: getSettings()[id],
  oninput: (e) => { saveSettings({ [id]: Number(e.target.value) }); updateSound(); },
  onchange: () => { if (id === 'sound') playSound('card'); },
})));
const yesNo = { true: T.setting.yes, false: T.setting.no };

const dialogs = {
  pause: () => ({
    title: T.paused,
    body: [
      button(signed('carte', T.help), () => openHelp(chosen), 'plaque'), button(signed('cheie', T.settings), () => over('settings'), 'plaque'), mute(),
      h('p', { class: 'soft' }, T.leaveNote, ' ', T.deal_no(game.state.seed), ' ', atWedding() && T.wedding.game(Progress.getWedding().at + 1)),
    ],
    end: [button(signed('usa', T.leave), () => leaveTable(atWedding() ? 'map' : 'chest'), 'quiet'), button(T.resume, () => open(null), 'red')],
  }),
  settings: () => {
    const s = getSettings();
    const set = (change) => { saveSettings(change); play?.redraw(); render(); };
    const bool = (label, name, now = s[name], more = {}) => choices(label, yesNo, now, (id) => set({ [name]: id === 'true', ...more }));
    return {
      title: T.settings,
      body: [
        choices(T.setting.speed, T.setting.speeds, s.speed, (id) => set({ speed: id })),
        bool(T.setting.old, 'old'),
        bool(T.setting.ritual, 'ritual'),
        choices(T.setting.chatter, T.setting.chatters, s.chatter, (id) => set({ chatter: id })),
        bool(T.setting.signs, 'signs', signsOn()),
        choices(T.setting.tap, T.setting.taps, tapsNow(), (id) => set({ taps: id })),
        bool(T.setting.points, 'points'),
        // Asking for the tips again starts them from the beginning.
        choices(T.setting.hints, yesNo, s.hints, (id) => set({ hints: id === 'true', seen: [] })),
        choices(T.setting.from, { ...Object.fromEntries(IDS.map((id) => [id, T.people[id].place])), other: T.origin.other }, s.from, (id) => { settle(id); render(); }),
        (() => {
          const mine = IDS.filter(Progress.hasBack);
          return mine.length > 1 && choices(T.setting.backs, Object.fromEntries(mine.map((id) => [id, T.people[id].place])), Progress.currentBack(), (id) => set({ back: id }));
        })(),
        (() => {
          const mine = IDS.filter(Progress.hasPlace);
          return mine.length > 0 && choices(T.setting.place, { none: T.setting.inside, ...Object.fromEntries(mine.map((id) => [id, T.people[id].place])) }, Progress.currentPlace() ?? 'none', (id) => { set({ place: id }); dress(); });
        })(),
        ...volumes(), mute(),
      ],
    };
  },
  help: () => ({
    title: T.help,
    body: [
      // During a game only its own rules are of use.
      screen !== 'play' && choices(T.chest.title, Object.fromEntries(Object.keys(KINDS).map((id) => [id, T.games[id].name])), helped, (id) => { helped = id; render(true); }),
      part('prose', T.games[helped].help.map(({ title, cards, text }) => [
        title && h('h3', {}, title),
        cards && part('samples signs', cards.map((card) => part('card', cardFace(card)))),
        h('p', {}, text),
      ]), h('p', { class: 'soft' }, T.helpWords)),
    ],
  }),
  hint: () => ({
    title: T.hints.title,
    body: [h('p', {}, T.hints.tips[hint])],
    end: [button(T.hints.off, () => { saveSettings({ hints: false }); open(null); }, 'quiet'), button(T.hints.ok, () => open(null), 'red')],
  }),
  round: () => {
    const { state } = game;
    const { title, intro, rows, change, note } = play.kind.summary(state, play.names);
    const sign = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
    const line = (label, values, cls) => h('tr', { class: cls }, h('th', { scope: 'row' }, label), values.map((v) => h('td', {}, String(v))));
    const last = state.winner !== null;
    return {
      title,
      body: [
        mood?.line && part('quote', h('img', { src: portrait(mood.id, mood.face), alt: '', width: 300, height: 300 }), h('p', {}, h('b', {}, T.people[mood.id].name), h('span', {}, mood.line))),
        intro && h('p', {}, intro),
        h('table', {},
          h('thead', {}, h('tr', {}, h('td', {}), play.sides.map((name) => h('th', { scope: 'col' }, name)))),
          h('tbody', {},
            rows.filter(Boolean).map(([label, values]) => line(label, values)),
            line(T.round.score, change.map(sign), 'strong'),
            line(T.round.after, state.score, 'chalk'))),
        h('p', { class: 'soft' }, note),
      ],
      end: [button(last ? T.round.end : T.round.next, () => { if (last) finish(); else { closeAll(); play.nextDeal(); } }, 'red')],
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
        part('sight', h('img', { src: `images/places/${id}-mic.webp`, alt: '', width: 420, height: 220 }), h('img', { class: 'host', src: portrait(id), alt: '', width: 300, height: 300 }), h('img', { class: 'verso', src: backImage(id), alt: '', width: 320, height: 520 })),
        h('p', {}, h('b', {}, name), `. ${about}`),
        h('p', { class: 'soft' }, Progress.hasPlace(id) ? T.map.yours : [Progress.hasBack(id) && `${T.map.onlyBack} `, T.map.locked(Progress.NEEDED - wins, name)].filter(Boolean).join('')),
        Progress.hasBack(id) && button(T.map.back + used(Progress.currentBack() === id), () => set({ back: id }), 'plaque'),
        Progress.hasPlace(id) && (Progress.currentPlace() === id ? button(T.map.inside, () => set({ place: null }), 'plaque') : button(T.map.table, () => set({ place: id }), 'plaque')),
      ],
      end: [button(T.close, () => open(null), 'quiet'), button(T.map.playHere, () => { saveSettings({ partner: id }); go('chest'); }, 'red')],
    };
  },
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
        best.wedding > 0 && h('p', {}, T.wedding.best(best.wedding)),
        h('p', { class: 'soft' }, T.records.fileNote),
        problem && h('p', { class: 'problem', role: 'alert' }, problem),
        part('row', button(T.records.save, saveFile, 'plaque'), button(T.records.load, chooseFile, 'plaque')),
      ],
    };
  },
  replace: () => ({
    title: T.records.load,
    body: [h('p', {}, T.records.sure)],
    end: [button(T.close, () => open(null), 'quiet'), button(T.records.replace, () => { Progress.restore(unpacked); location.reload(); }, 'red')],
  }),
  about: () => ({
    title: T.about,
    body: [h('p', {}, T.author), link(T.profile, PROFILE), link(T.source, REPOSITORY), h('p', {}, T.privacy), h('p', {}, T.credits), h('p', {}, T.oldFont), link(T.oldFontLink, 'https://www.dafont.com/arhaic-romanesc.font'), h('p', {}, T.license), h('p', { class: 'soft' }, T.version(APP_VERSION))],
  }),
  install: () => ({ title: T.install, body: [h('p', {}, T.installApple)] }),
  tabs: () => ({ title: T.update, body: [h('p', {}, T.otherTab)] }),
};

function saveFile() {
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
  const place = Progress.currentPlace();
  el.classList.toggle('placed', !!place);
  el.style.setProperty('--place', place ? `url('${new URL(`images/places/${place}-mare.webp`, document.baseURI)}')` : 'none');
}

// For screen readers: what changed by itself, or as a result. The element is
// always there and only its text changes, or it wouldn't be read out.
function say(text) { document.getElementById('said').textContent = text; }

// fresh: something else is shown in the same place, so start at its top.
function render(fresh = false) {
  const app = document.getElementById('app');
  const overlay = document.getElementById('overlay');
  const focused = document.activeElement?.textContent;
  if (dialog && !shown) opener = focused;
  const kept = app.querySelector('.scroll')?.scrollTop ?? 0;
  if (screen !== 'play' || seen !== 'play' || !app.contains(play.el)) {
    app.replaceChildren(h('div', { class: `screen ${screen}`, tabindex: -1 }, screens[screen]()));
    dress();
    if (seen === screen && app.querySelector('.scroll')) app.querySelector('.scroll').scrollTop = kept;
  }
  document.documentElement.classList.toggle('old', getSettings().old);
  app.inert = !!dialog;
  if (dialog) {
    // The same dialog drawn again, after a choice: stay where the reader was.
    const place = dialog === shown && !fresh ? overlay.querySelector('.scroll').scrollTop : 0;
    const { title, body = [], end = [button(T.close, () => open(null), 'red')] } = dialogs[dialog]();
    overlay.replaceChildren(h('div', { class: 'backdrop' }, framed(`for-${dialog}${dialog === shown ? ' steady' : ''}`, dialog, h('div', { class: `sheet ${dialog}${dialog === shown ? ' steady' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', {}, title), h('div', { class: 'scroll' }, body), h('div', { class: 'row foot' }, end)))));
    overlay.querySelector('.scroll').scrollTop = place;
  } else overlay.replaceChildren();
  makeRoom();
  const closed = shown && !dialog;
  const same = screen === seen;
  if (!same) arrived = arrive(app.firstElementChild);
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
  navigation.refresh();
}

// What somebody left on the edge of a dialog, or of the result.
const LEFT = { about: ['palarie-neagra'], records: ['raboj', 'pisica-spate'], hint: ['tablita'], won: ['sticla', 'pahare'], lost: ['sticla', 'cana'], feast: ['sticla', 'pahare', 'stergar'] };
// These come over the edge too: a brim, a tail, a towel.
const OVER = { 'palarie-paie': 'palarie-paie-fata', 'palarie-neagra': 'palarie-neagra-fata', 'pisica-spate': 'pisica-spate', stergar: 'stergar' };
// At the table it's the hat of somebody who's playing.
const HATS = { vasile: 'palarie-paie', patru: 'palarie-neagra', aron: 'palarie-neagra' };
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
const PAGES = ['origin', 'map', 'nunta'];
function rustle(fresh) {
  if (dialog !== shown) {
    if (dialog === 'round') return;
    if (shown !== 'round' || dialog) playSound(dialog ? 'page' : 'leaf');
  } else if (fresh) playSound('page');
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
  if (screen === 'play') KINDS[chosen].deck.forEach((card) => files.add(`images/cards/${card}.webp`));
  const loaded = [...files].map((src) => { const img = new Image(); img.src = src; return img.decode().catch(() => {}); });
  await Promise.race([Promise.all(loaded), new Promise((done) => { setTimeout(done, PATIENCE); })]);
  el.classList.replace('coming', 'came');
}

const warmUp = () => warm([
  ...(screen === 'cover' ? [`images/room-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp`, 'images/grinda.webp', 'images/hartie.webp', 'images/chest/capac.webp', 'images/chest/picioare.webp', ...DRAWERS.map((id, i) => `images/chest/sertar-${i + 1}.webp`)] : []),
  ...(['chest', 'setup'].includes(screen) ? [backImage(Progress.currentBack()), ...KINDS[chosen].deck.map((card) => `images/cards/${card}.webp`)] : []),
]);
addEventListener('load', () => { warmUp(); fetchFirstSounds(); });

function go(next) { screen = next; dialog = null; under = []; render(); }
// Closing goes back to the dialog beneath, if there was one.
function open(next) {
  dialog = next ?? under.pop() ?? null;
  if (dialog) play?.pause();
  render();
  if (!dialog) play?.resume();
}
function closeAll() { under = []; dialog = null; render(); play?.free(); }
function over(next) { under.push(dialog); dialog = next; render(); }
function pause() {
  if (screen !== 'play' || dialog === 'pause' || (dialog && dialog !== 'round')) return;
  if (dialog) over('pause'); else open('pause');
}

const navigation = createNavigation({
  where: () => ({ screen, dialog }),
  act: (action) => {
    if (action === 'pause') pause();
    else if (['cover', 'chest', 'map'].includes(action)) go(action);
    else open(null);
  },
});

document.documentElement.lang = language;
document.documentElement.dataset.version = APP_VERSION; // for errors.js
window.addEventListener('app-broken', () => { play?.stop(); keepAwake(0); setMusic(null); });
preventAccidents();
watchTouches();
startAudio();
// Not on 'blur', which also fires for a select, the developer tools or a
// click on another window.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!dialog) pause(); } else if (screen === 'cover') Updates.lookForUpdate();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (dialog && dialog !== 'round') open(null); else if (screen === 'play') pause(); else if (screen !== 'cover') go(backAction({ screen, dialog: null }));
});
window.addEventListener('resize', () => play?.redraw());
Updates.startUpdates(() => { if (screen === 'cover' && !dialog) render(); });
render();
