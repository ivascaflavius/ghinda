// play.js
// Runs a game at the table: whose turn it is, how long things take, who says
// what. The rules are in games/, and what each game shows is in kinds/.

import { T } from './text.js';
import { getSettings, pace, saveSettings, showsPoints } from './settings.js';
import { createRandom, mixSeed } from './random.js';
import { KINDS } from './kinds.js';
import { IDS, moodOf, profile, thinking } from './ai/characters.js';
import { leastUseful, reaction } from './ai/popa.js';
import { createSpeech, faceFor } from './speech.js';
import { advice, ofCard } from './tongue.js';
import { cardName } from './dom.js';
import { pack } from './games/pack.js';
import { createTable } from './ui/table.js';
import { playSound, setTension } from './audio.js';
import { LESSONS, same } from './lesson.js';
import { DEALT_AGAIN } from './sent.js';
import { applyLight } from './lamp.js';

const THINK = 750;
const LOOK = 1300; // how long a finished trick stays
const COLLECT = 380;
const HURRY = 22000;
const PACKET = 130; // between one packet of cards and the next
const PICKED_UP = 260; // the cards are in the hand as they came, and are looked at before they're put in order
const LANDS = 260; // how long a slammed card is in the air
const CAT = 0.14; // how likely the cat is to try, with each new deal
const LOOKED = 1100; // how long the cards lie face down, unless they're picked up sooner
const GLIMPSE = 0.3; // how likely it is that the card where the pack was cut is seen
const OOPS = 0.035; // that Florea turns one over while dealing
const GUST = 0.03; // that the wind blows the lamp out, with each new deal
const REGRET = 1900; // how long there is to take a card back
const isLate = () => new Date().getHours() < 5;
const DRUMS = 13000; // before somebody drums on the table
// How quickly each of them deals.
const DEALING = { florea: 0.72, vasile: 1.5, patru: 0.95, ileana: 0.85, hans: 1.3, aron: 1.1 };
const NEAR = 0.6; // of the way to the target, from where every blow counts

const smallScreen = () => Math.min(innerWidth, innerHeight) < 600;
export const signsOn = () => !!getSettings().signs;
/** Whether the player hasn't said yet, on a screen where the cards are small. */
export const signsHelp = () => getSettings().signs === null && smallScreen();
export const tapsNow = () => getSettings().taps ?? 'one';

// game: { state, people: [null, ...ids by seat], level }
export function startPlay(game, { onChange, onPause, onRound, onTaught, onEnd, onHint, onLast, onRules, onEaten, onStolen, onFeast, onDrunk, onSaid, onMeant, onAdvice, remembers, knowsYou, path, say }) {
  const { people, level } = game;
  let { state } = game;
  const kind = KINDS[state.game];
  const { Rules } = kind;
  let timer = null;
  let hurry = null;
  let paused = false;
  let mixed = -1; // the deal that was last shuffled for
  let dealing = false; // the cards are on their way from the pack
  let aside = null; // what's said a little later, by the way
  let picked = null; // picks up the cards that lie face down
  let lit = null; // the lamp is lit again
  let handed = null; // the player deals: gives the next packet
  let oops = -1; // the deal in which one was turned over already
  let hurried = null; // skips the rest of the look at a finished trick
  let looking = null; // { to, ms }: a finished trick, or a card turned over, is still on the table
  const knocks = {}; // Popa: who is about to knock
  const talk = createSpeech();
  // What's the same for everybody stays the same: no moods there.
  const even = game.daily || game.fixed || game.lesson || game.sent;
  const knows = getSettings().learns && !even && knowsYou ? knowsYou() : null;
  const lost = people.map(() => 0); // rounds in a row
  let glasses = 0;
  // One of the cards may have a corner turned down. It's worth as much as before.
  const marked = !even && !kind.live && state.seed % 6 === 0 ? kind.deck[(state.seed >>> 4) % kind.deck.length] : null;
  let noticed = false;
  let laughed = false;
  // On the easiest level a card may be taken back, once a round.
  let undo = null; // how it was before the card, while there's still time
  let tookBack = -1;
  const mayRegret = (before) => level === 'usor' && !even && !kind.live && !kind.solo && tookBack !== before.dealNo;
  const profiles = people.map((id) => id && { ...profile(id, level), note: {}, knows: ['hans', 'ileana'].includes(id) ? knows : null });
  function moods() {
    if (even) return;
    profiles.forEach((one, seat) => { if (one) one.curaj = Math.min(1, Math.max(0, profile(one.id, level).curaj + moodOf(one.id, { lost: lost[seat], glasses }))); });
  }

  // The lesson that's being taught, how far it has come, and how many of the
  // player's own choices were in it.
  const lesson = game.lesson ? LESSONS[game.lesson] : null;
  const words = lesson && T.lesson.of[game.lesson];
  let told = 0;
  let mine = 0;
  const whose = (step) => step.seat ?? state.turn;

  const table = createTable({
    told: path, kind, people, target: state.options.target, size: Math.max(...state.hands.map((hand) => hand.length)), onPause, onMove: (step, how) => { if (step.type === 'next') proceed(); else if (step.type === 'finish') finishRound(); else if (lesson || !tooLate(step)) move(step, how); },
    marked, onTally: () => { if (people.includes('hans')) table.speak(people.indexOf('hans'), T.table.tally, 'banuitor', 3600); else onAdvice('hans', T.table.tally); }, onBack: takeBack,
    onAsk: advise, onHurry: hurryOn, onPick: () => picked?.(), onHand: () => handed?.(),
    // Whether it was a refusal: the same tap may only be in a hurry.
    onRefused: (why) => { if (hurryOn()) return false; table.tell(why); say(why); playSound('no'); return true; },
    onToast: () => toast(),
    onLast, onRules, onMeant,
    sorts: () => getSettings().sorts || !!game.lesson,
    onEaten: (id, what) => { speak(people.indexOf(id), 'gustare'); onEaten(what); },
    onFeast,
    onSpilt: () => { const seat = 1 + Math.floor(Math.random() * (people.length - 1)); table.speak(seat, T.table.spilt[people[seat]], 'ingrijorat', 3000); },
    onStolen: (id) => { speak(people.indexOf(id), 'pisica'); onStolen(id); },
  });

  function regret(before) {
    undo = before;
    table.offerBack(!!before);
  }
  function takeBack() {
    if (!undo || paused) return;
    clearTimeout(timer);
    state = undo;
    tookBack = state.dealNo;
    regret(null);
    looking = null;
    hurried = null;
    table.cleared();
    playSound('collect');
    onChange(state);
    const seat = people.length === 4 ? 2 : 1;
    table.speak(seat, T.table.takeIt[people[seat]], 'vesel', 2600);
    carryOn();
  }

  // The glasses were tapped.
  function toast() {
    if (paused) return false;
    playSound('clink');
    glasses++;
    moods();
    speak(1 + Math.floor(Math.random() * (people.length - 1)), 'noroc');
    onDrunk(people.filter(Boolean));
    return true;
  }

  // The lesson: what has to be done, and badea Vasile saying why. He goes on
  // saying it until it's done.
  function teach() {
    const text = words.tips[mine];
    table.point(lesson.moves[told]);
    table.speak(people.indexOf('vasile'), text, 'normal', 1e8);
    say(text);
  }

  // Whoever has seen enough of a trick may tap it away, but not with the same
  // tap that finished it.
  function hurryOn() {
    if (!hurried || paused || performance.now() - hurried.since < 400) return false;
    const { go } = hurried;
    hurried = null;
    clearTimeout(timer);
    go();
    return true;
  }

  // Somebody who isn't playing looks over the shoulder. They see one hand only.
  const idle = IDS.filter((id) => !people.includes(id));
  const watcher = idle[state.seed % idle.length];
  // Where results are compared everybody plays alone.
  const mayAsk = () => getSettings().chibit && !game.daily && !game.fixed && !game.lesson && !game.sent && !kind.live && !paused && state.turn === 0 && ['bid', 'bet', 'play'].includes(state.phase);
  function advise() {
    if (!mayAsk() || looking || waiting()) return;
    const view = seen();
    const best = kind.chooseMove(view, profile(watcher, level), createRandom(mixSeed(state.seed ^ 0x9e3779b9, (state.n ?? state.dealNo * 100 + view.tricks.length * 5) + 77)));
    table.advise(best.type === 'card' ? best.card : null);
    onAdvice(watcher, advice(watcher, T.chibit.would(state.game, best, view)));
  }

  const taps = () => (kind.quick ? 'one' : tapsNow());
  const later = (ms, then) => { clearTimeout(timer); timer = setTimeout(then, pace(ms)); };
  const seen = () => Rules.view(state, 0);

  function speak(seat, moment, tell = false) {
    const id = people[seat];
    if (!id || game.lesson) return false;
    const line = talk(id, moment, getSettings().chatter);
    if (line) onSaid(id, line);
    if (line) table.speak(seat, line, tell ? profiles[seat].gol : faceFor(moment), Math.max(2600, pace(3400)));
    return !!line;
  }

  // The cards aren't dealt yet, as far as anybody at the table knows.
  const waiting = () => ['bid', 'bet', 'play'].includes(state.phase) && (state.cut === null || dealing);

  function draw() {
    // The first round is there to learn the cards by.
    table.el.classList.toggle('signs', signsOn() || (!!game.lesson && signsHelp()));
    table.el.classList.toggle('throws', getSettings().throws);
    table.el.classList.toggle('lesson', !!game.lesson);
    if (!looking && !waiting()) table.render(seen(), { taps: taps(), showPoints: showsPoints(level), busy: paused, ask: mayAsk() });
  }

  // The last rounds, when somebody may soon have won.
  const near = () => !kind.solo && Math.max(...state.score) >= state.options.target * NEAR;

  // How hard this card is put down, by this person. Hans never bangs.
  function blow(before, step, seat) {
    const hard = kind.slam(before, step);
    if (!hard || !people[seat]) return hard && Math.min(2, hard + Number(near()));
    const { pumn } = profiles[seat];
    if (!pumn) return 1;
    return hard === 2 || Math.random() < pumn + (near() ? 0.3 : 0) ? 2 : 1;
  }
  function thump(ms = 0) {
    playSound('pound', ms / 1000);
    table.thump(ms);
  }

  // Tips, each shown once, the first time it's of use.
  function hint(now) {
    const { hints, seen: known } = getSettings();
    const id = hints && (now ?? kind.hint(seen()));
    if (!id || known.includes(id)) return false;
    saveSettings({ seen: [...known, id] });
    onHint(id);
    return true;
  }

  function carryOn() {
    clearTimeout(timer);
    clearTimeout(hurry);
    if (paused) return;
    const undealt = waiting();
    setTension(undealt ? false : kind.tense ? kind.tense(seen()) : near());
    if (looking) { finishTrick(); return; }
    if (undealt) { if (dealing) handOut(); else shuffleAndCut(); return; }
    draw();
    if (state.phase === 'over') return;
    if (state.phase === 'summary') {
      // The new games tell the result at the table; the others in a dialog.
      if (!kind.solo) later(500, () => { table.hush(); onRound(state); });
      return;
    }
    if (lesson) {
      const step = lesson.moves[told];
      if (whose(step) === 0) teach();
      else later(kind.live ? 700 : THINK, () => move(step, { settled: true }));
      return;
    }
    if (kind.live) { live(); return; }
    if (state.turn === 0) {
      if (hint()) return;
      if (state.phase === 'play') say(kind.status(seen(), table.names) || T.table.yourTurn);
      hurry = setTimeout(() => {
        // Áron doesn't mind waiting.
        const bored = people.map((id, i) => i).filter((i) => people[i] && people[i] !== 'aron');
        if (bored.length) {
          const how = ['degete', 'degete', 'scaun', 'sorbi'][Math.floor(Math.random() * 4)]; // fingers, a chair or a sip
          playSound(how);
          if (how === 'degete') table.drum(bored[Math.floor(Math.random() * bored.length)]);
        }
        hurry = setTimeout(() => speak(1 + Math.floor(Math.random() * (people.length - 1)), 'grabeste'), HURRY - DRUMS);
      }, DRUMS);
      return;
    }
    const { step, ms } = decide();
    later(undo ? Math.max(ms, REGRET / Math.min(1, pace(1))) : ms, () => move(step));
  }

  // What whoever's on turn does, and how long they'd think about it.
  function decide(quick = false) {
    const { turn } = state;
    const mind = quick ? { ...profiles[turn], tries: Math.min(24, profiles[turn].tries) } : profiles[turn];
    // A chance of its own for each decision, so a game can be played again.
    const n = state.n !== undefined ? state.n : state.dealNo * 1000 + state.tricks.length * 40 + state.trick.length * 4 + turn + (state.phase === 'bid' ? 500 : 0);
    mind.note.doubt = undefined;
    // They've made up their mind at once, but it's shown after as long as it
    // would have taken. Where it could give a lie away, it only goes by chance.
    const step = kind.chooseMove(Rules.view(state, turn), mind, createRandom(mixSeed(state.seed ^ 0x5bd1e995, n)));
    // Whoever's out only watches, so the others don't take their time.
    const ms = THINK * thinking(mind.id, kind.tells ? 0.4 : mind.note.doubt, Math.random()) * (state.out?.includes(0) ? 0.5 : 1);
    return { step, ms };
  }

  // The others play the round to its end at once, for whoever is out and doesn't
  // want to watch. They think less, or a phone would stand still meanwhile.
  function finishRound() {
    if (paused || !kind.watching?.(seen())) return;
    clearTimeout(timer);
    undo = null;
    while (state.phase === 'play') state = Rules.apply(state, decide(true).step);
    onChange(state);
    roundIsOver();
  }

  // The table with nothing dealt yet, or only some of it.
  function drawDealing(counts = people.map(() => 0)) {
    const now = seen();
    table.render({ ...now, turn: -1, hand: now.hand.slice(0, counts[0]), counts }, { plays: [], busy: true, dealing: true });
  }

  // One shuffles, and whoever sits before them cuts the pack or knocks on it.
  function shuffleAndCut() {
    // Everybody has the same cards in the game of the day, so nobody cuts them.
    // One that was sent goes as it went for whoever sent it.
    if (!getSettings().ritual || game.daily || game.fixed || game.sent) {
      playSound('shuffle');
      const then = game.sent?.cuts[state.dealNo] ?? 0;
      state = then === DEALT_AGAIN ? dealtAgain(state) : Rules.cut(state, then);
      onChange(state);
      carryOn();
      return;
    }
    const { dealer } = state;
    const cutter = (dealer + people.length - 1) % people.length;
    const tellAll = (text) => { table.tell(text); say(text); };
    const size = kind.cutTo?.(state) ?? kind.deck.length;
    const decide = (at) => {
      const cut = () => {
        state = Rules.cut(state, at);
        dealing = true;
        onChange(state);
        carryOn();
      };
      table.ask(null);
      // The card where it was cut may be seen, by whoever is quick.
      const whole = at && size === kind.deck.length && !kind.live && Math.random() < GLIMPSE ? pack(kind.deck, { ...state, cut: 0 }) : null;
      table.deck(at ? 'cutting' : 'knocked', cutter, whole?.[at - 1]);
      if (whole && people.includes('ileana') && Math.random() < 0.6) aside = setTimeout(() => { if (!paused) table.speak(people.indexOf('ileana'), T.table.glimpsed(whole[at - 1]), 'siret', 2600); }, pace(1000));
      tellAll((at ? T.table.cuts : T.table.knocks)(table.names[cutter], cutter === 0));
      playSound(at ? 'cut' : 'knuckles');
      later(at ? 900 : 650, cut);
    };
    drawDealing();
    const again = mixed === state.dealNo; // back from a pause
    mixed = state.dealNo;
    table.deck(again ? '' : 'mixing', dealer);
    if (!again) {
      tellAll(T.table.shuffles(table.names[dealer], dealer === 0));
      playSound('shuffle');
    }
    later(again ? 200 : 850, () => {
      table.deck('', cutter);
      if (cutter === 0) {
        if (hint('cut')) return;
        table.tell('');
        say(T.table.cutOrKnock);
        // Anywhere but the very ends, as with a real pack.
        table.ask({ title: T.table.cutOrKnock, size, cut: decide, knock: () => decide(0), buttons: [
          { label: T.table.cutIt, sign: 'setari/taiat', act: () => decide(3 + Math.floor(Math.random() * (size - 6))) },
          { label: T.table.knockIt, sign: 'bat', act: () => decide(0) },
        ] });
        return;
      }
      later(420, () => {
        const random = createRandom(mixSeed(state.seed ^ 0x3c6ef372, state.dealNo));
        decide(random() < 0.15 + profiles[cutter].pumn * 0.7 ? 0 : 3 + Math.floor(random() * (size - 6)));
      });
    });
  }

  const dealtAgain = (now) => Rules.cut({ ...now, seed: mixSeed(now.seed, 7717 + now.dealNo) }, 0);

  // Packets go round from the one after the dealer. A hand shows its cards a
  // little after they've left the pack.
  function handOut() {
    const { dealer } = state;
    const left = [...seen().counts];
    const packets = [];
    (typeof kind.packets === 'function' ? kind.packets(state) : kind.packets ?? []).forEach((size) => {
      for (let i = 1; i <= people.length; i++) {
        const seat = (dealer + i) % people.length;
        const n = Math.min(size, left[seat]);
        if (n) { packets.push({ seat, n }); left[seat] -= n; }
      }
    });
    const counts = people.map(() => 0);
    const turned = people[dealer] === 'florea' && oops !== state.dealNo && !even && !kind.live && !kind.cutTo && packets.length > 3 && Math.random() < OOPS ? 2 : -1;
    let at = 0;
    const next = () => {
      const landed = packets[at - 2];
      if (landed) counts[landed.seat] += landed.n;
      if (at >= packets.length + 2 || !packets.length) {
        table.deck(null);
        drawDealing(counts);
        // They lie face down until they're picked up.
        const take = () => {
          picked = null;
          clearTimeout(timer);
          table.turnUp();
          playSound('draw');
          later(PICKED_UP + 200, () => { dealing = false; carryOn(); });
        };
        if (!counts[0]) { later(PICKED_UP, () => { dealing = false; carryOn(); }); return; }
        picked = take;
        later(LOOKED, take);
        return;
      }
      drawDealing(counts);
      const going = packets[at];
      if (going && turned === at) {
        // One lands face up, so they're dealt again.
        oops = state.dealNo;
        table.pass(dealer, going.seat, 1, { style: people[dealer], card: state.hands[going.seat][0] });
        playSound('card');
        table.speak(dealer, T.table.oops, 'ingrijorat', 2200);
        later(2100, () => {
          state = dealtAgain(state);
          onChange(state);
          table.cleared();
          playSound('shuffle');
          later(700, handOut);
        });
        return;
      }
      if (going) { table.pass(dealer, going.seat, going.n, { style: people[dealer] }); playSound('draw'); }
      at++;
      if (!handed || at >= packets.length) later(PACKET * (DEALING[people[dealer]] ?? 1), next);
    };
    drawDealing();
    table.deck('', dealer);
    const mineToDeal = dealer === 0 && getSettings().deals && packets.length > 0;
    table.tell(mineToDeal ? T.table.dealThem : packets.length ? T.table.dealing(table.names[dealer], dealer === 0) : '');
    if (!mineToDeal) { later(320, next); return; }
    table.dealing(true);
    handed = () => { if (paused || at >= packets.length) return; clearTimeout(timer); next(); if (at >= packets.length) { handed = null; table.dealing(false); } };
  }

  function finishTrick() {
    if (looking.laid) { layDown(looking); return; }
    const { to, ms, moment, gain } = looking;
    if (moment) { speak(moment.seat, moment.moment); looking.moment = null; }
    const go = () => {
      hurried = null;
      regret(null);
      if (gain > 0 && showsPoints(level)) table.gain(gain);
      table.collect(to);
      playSound('collect');
      later(COLLECT, () => { looking = null; table.cleared(); carryOn(); });
    };
    hurried = { go, since: performance.now() };
    later(undo ? Math.max(ms, REGRET / Math.min(1, pace(1))) : ms, go);
  }

  // Somebody laid down all they had, and the others do the same one after
  // another. A tap shows them all, and the next one takes them away.
  function layDown({ laid, to, view }) {
    const show = (n) => {
      const down = laid.slice(0, n);
      const has = (seat) => down.some((one) => one.seat === seat);
      table.render({ ...view, hand: has(0) ? [] : view.hand, counts: view.counts.map((c, seat) => (has(seat) ? 0 : c)) }, { plays: [], laid: down, busy: true, showPoints: showsPoints(level) });
    };
    const go = () => {
      hurried = null;
      table.collect(to);
      playSound('collect');
      later(COLLECT, () => { looking = null; table.cleared(); carryOn(); });
    };
    const next = (n) => {
      show(n);
      if (n > 1) playSound('card');
      const all = n === laid.length;
      hurried = { go: all ? go : () => next(laid.length), since: performance.now() };
      later(all ? 2600 : n > 1 ? 750 : 1500, all ? go : () => next(n + 1));
    };
    next(1);
  }

  // Popa prostu': cards go round, and anybody with four alike knocks as soon
  // as they notice. A knock waits for nobody's turn, so each has its own clock.
  function live() {
    const calm = state.options.pace === 'tihnit';
    people.forEach((id, seat) => {
      const may = id && !state.knocks.includes(seat) && (state.phase === 'knock' || Rules.hasFour(state.hands[seat]));
      if (!may) { clearTimeout(knocks[seat]); delete knocks[seat]; return; }
      if (knocks[seat]) return;
      knocks[seat] = setTimeout(() => { delete knocks[seat]; move({ type: 'knock', seat }); }, reaction(profiles[seat], Math.random) * (calm ? 3 : 1) * (state.phase === 'knock' ? 1 : 1.5));
    });
    if (state.phase !== 'play') { table.countdown(0); return; }
    if (state.turn === 0) {
      if (hint()) return;
      if (calm) return;
      const time = pace(Math.max(2000, 4000 - state.passes * 60));
      table.countdown(time);
      clearTimeout(timer);
      timer = setTimeout(() => move({ type: 'card', card: leastUseful(state.hands[0]) }), time);
      return;
    }
    table.countdown(0);
    later(Math.max(380, 720 - state.passes * 14) * (0.85 + Math.random() * 0.4), () => {
      const { turn } = state;
      move(kind.chooseMove(Rules.view(state, turn), profiles[turn], createRandom(mixSeed(state.seed ^ 0x5bd1e995, state.n))));
    });
  }
  function hush() { Object.keys(knocks).forEach((seat) => { clearTimeout(knocks[seat]); delete knocks[seat]; }); }

  // What a card does to the face of whoever gets it.
  function flinch(card, to) {
    const { id, curaj } = profiles[to] ?? {};
    if (!id) return;
    if (card === Rules.POPA && id !== 'aron' && Math.random() < 0.6) table.look(to, 'ingrijorat', 1100);
    else if (Rules.mostAlike(state.hands[to]) === 3 && Math.random() < curaj * 0.6) table.look(to, 'vesel', 1100);
  }

  function reactToTrick({ cards, winner }) {
    say(T.table.takes(table.names[winner]));
    if (!kind.big(cards.map((p) => p.card))) return;
    // Nobody has ever heard Áron laugh twice in an evening.
    if (people[winner] === 'aron' && !laughed && getSettings().chatter !== 'tace' && Math.random() < 0.05) { laughed = true; table.speak(winner, T.table.laugh, 'vesel', 2600); return; }
    const lost = cards.find(({ seat, card }) => seat !== 0 && Rules.teamOf(seat, people.length) !== Rules.teamOf(winner, people.length) && kind.fat(card));
    if (lost && Math.random() < 0.5) speak(lost.seat, 'pierde_mana');
    else if (winner !== 0) speak(winner, 'ia');
    else if (people.length === 4) speak(2, 'bravo');
  }

  function proceed() {
    if (lesson) { onTaught(); return; }
    if (state.winner !== null) onEnd();
    else nextDeal();
  }

  // A button is still there for a moment after its move is done, and may be
  // touched twice. The second touch means nothing.
  function tooLate(step) {
    try { Rules.apply(state, step); return false; } catch (err) { if (/^Not allowed/.test(err.message)) return true; throw err; }
  }

  // hard: it was thrown, and fast. settled: it's in the lesson.
  function move(step, { hard = false, settled = false } = {}) {
    if (paused) return;
    if (lesson) {
      const next = lesson.moves[told];
      if (!settled) {
        if (!next || whose(next) !== 0 || !same(step, next)) { table.tell(T.lesson.other); say(T.lesson.other); playSound('no'); return; }
        mine++;
        table.quiet(people.indexOf('vasile'));
      }
      told++;
    }
    table.point(null);
    clearTimeout(timer);
    clearTimeout(hurry);
    const before = state;
    const seat = step.seat ?? state.turn;
    state = Rules.apply(state, step);
    onChange(state);
    regret(seat === 0 && step.type === 'card' && !settled && mayRegret(before) && state.phase !== 'summary' ? before : null);
    let slam = 0;
    // Whether a lie shows, whoever sees it.
    const tell = !!people[seat] && !!kind.tells?.(before, step, Math.random);
    if (kind.live && step.type === 'card') {
      table.pass(seat, state.turn);
      playSound('draw');
      flinch(step.card, state.turn);
    } else if (step.type === 'card') {
      slam = hard ? 2 : blow(before, step, seat);
      if (slam === 2) thump(LANDS);
      else if (slam) playSound('slam', LANDS / 1000);
      else playSound('card');
      say(T.table.played(table.names[seat], cardName(step.card)));
      const call = state.calls?.length > before.calls?.length && state.calls.at(-1);
      if (call) {
        const text = T.table.call(call.points, call.suit);
        table.announce(text);
        say(`${table.names[seat]}: ${text}`);
        playSound('call');
        speak(seat, 'anunt');
      } else if (slam) speak(seat, 'taie');
      const ileana = people.indexOf('ileana');
      if (step.card === marked && seat !== ileana && ileana > 0 && !noticed && getSettings().chatter !== 'tace') { noticed = true; table.speak(ileana, T.table.marked, 'siret', 3200); }
      const called = kind.called?.(before, state, seat, step.card, table.names);
      if (called) { table.announce(called); say(called); }
    } else {
      const { announce, sound, then, moment, say: text = announce } = kind.react(before, state, seat, step, table.names);
      if (announce) table.announce(announce);
      if (sound === 'pound') thump(); else if (sound) playSound(sound);
      if (then) playSound(then, 0.55);
      if (moment) speak(seat, moment);
      if (text) say(text);
    }
    const extra = kind.moment?.(before, state, seat, step, tell);
    if (extra && !speak(seat, extra, tell) && tell) table.look(seat, profiles[seat].gol, 2600);
    const show = kind.show?.(before, state);
    if (show) {
      looking = show;
      const then = Rules.view(before, 0);
      if (show.without === 0) then.hand = [];
      if (show.without !== undefined) then.counts = then.counts.map((n, i) => (i === show.without ? 0 : n));
      if (show.laid) looking.view = { ...then, turn: -1 };
      else table.render({ ...then, turn: -1, claimer: before.claimer, claim: before.claim ?? step.rank }, { plays: show.plays, busy: true, showPoints: showsPoints(level) });
    } else if (state.tricks?.length > before.tricks?.length && state.dealNo === before.dealNo) {
      const last = state.tricks.at(-1);
      looking = { to: last.winner, ms: LOOK, gain: kind.solo || Rules.teamOf(last.winner, people.length) ? 0 : state.points[0] - before.points[0] };
      reactToTrick(last);
      // Points and new cards arrive when the trick is taken, not before.
      const still = Rules.view(before, 0);
      table.render({
        ...still, turn: -1, trump: state.trump,
        hand: still.hand.filter((card) => card !== step.card),
        counts: still.counts.map((n, i) => (i === seat && step.card ? n - 1 : n)),
      }, { plays: last.cards, busy: true, showPoints: showsPoints(level), slam, dull: state.phase === 'summary' && people[seat] && last.winner !== seat && !kind.big([step.card]) && Math.random() < 0.4 ? step.card : null });
    } else if (slam) table.render(seen(), { taps: taps(), showPoints: showsPoints(level), busy: true, slam });
    if (state.phase === 'summary' && kind.solo && !looking) { roundIsOver(); return; }
    carryOn();
  }

  // Where the result is told at the table.
  function roundIsOver() {
    hush();
    table.countdown(0);
    const gain = state.summary.change[0];
    const good = kind.live ? !gain : gain > 0;
    playSound(gain || kind.live ? (good ? 'good' : 'bad') : 'chalk');
    const after = kind.afterwards?.(state);
    if (after) later(700, () => speak(after.seat, after.moment));
    draw();
  }

  function nextDeal() {
    const { change } = state.summary ?? {};
    if (change) people.forEach((id, seat) => { const mine = change[Rules.teamOf?.(seat, people.length) ?? seat]; lost[seat] = mine < Math.max(...change) ? lost[seat] + 1 : 0; });
    moods();
    state = Rules.apply(state, { type: 'next' });
    onChange(state);
    if (state.phase === 'over') return;
    table.cleared();
    if (Math.random() < CAT) table.steal();
    else if (!even && getSettings().light === 'aprinsa' && Math.random() < GUST) blownOut();
    else if (!even && isLate() && getSettings().chatter !== 'tace' && Math.random() < 0.3) {
      const seat = 1 + Math.floor(Math.random() * (people.length - 1));
      table.speak(seat, T.table.yawns[people[seat]], 'normal', 3000);
    }
    carryOn();
  }

  // Dark for a moment, until somebody finds the matches. Nothing is saved.
  function blownOut() {
    document.documentElement.classList.add('out');
    playSound('fitil');
    const seat = 1 + Math.floor(Math.random() * (people.length - 1));
    table.speak(seat, T.table.blownOut[people[seat]], 'ingrijorat', 2600);
    lit = setTimeout(() => { applyLight(); playSound('fitil'); }, 2800);
  }

  return {
    el: table.el,
    kind,
    names: table.names,
    sides: table.sides,
    begin() {
      if (!game.lesson && !game.trial && !state.dealNo && !(state.n ?? state.tricks.length + state.trick.length)) {
        // Somebody remembers how it went the last time.
        const old = getSettings().chatter !== 'tace' && remembers();
        if (old) onSaid(people[old.seat], old.line);
        if (old) table.speak(old.seat, old.line, old.face, Math.max(3000, pace(3800)));
        else speak(people.length === 2 ? 1 : 2, 'start');
      }
      carryOn();
    },
    // Who's glad and who isn't, said while the result is being read.
    afterRound() {
      const now = kind.mood(state);
      if (!now) return {};
      const id = people[now.seat];
      const moment = now.glad ? 'runda_buna' : 'runda_rea';
      // The partner may have a word about one card of yours.
      const about = people.length === 4 && now.seat === 2 && getSettings().chatter !== 'tace' && Math.random() < 0.55 && kind.remark?.(state);
      if (about) return { id, line: ofCard(id, about.good ? 'bine' : 'rau', about.card), face: about.good ? 'vesel' : 'banuitor' };
      return { id, line: talk(id, moment, getSettings().chatter), face: faceFor(moment) };
    },
    nextDeal,
    pause() { paused = true; hurried = null; picked = null; handed = null; table.dealing(false); clearTimeout(aside); clearTimeout(timer); clearTimeout(hurry); hush(); table.countdown(0); },
    // Playing again without carrying on yet: the next step comes from elsewhere.
    free() { paused = false; },
    resume() {
      if (!paused) return;
      paused = false;
      if (looking) { looking = null; table.cleared(); }
      carryOn();
    },
    redraw: draw,
    stop() { paused = true; clearTimeout(lit); applyLight(); clearTimeout(aside); clearTimeout(timer); clearTimeout(hurry); hush(); table.destroy(); },
  };
}
