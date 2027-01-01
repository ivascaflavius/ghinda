// play.js
// Runs a game at the table: whose turn it is, how long things take, who says
// what. The rules are in games/, and what each game shows is in kinds/. What's
// done before the first card, after each trick and by everybody around is in
// play/.

import { T } from './text.js';
import { getSettings, pace, saveSettings, showsPoints } from './settings.js';
import { createRandom, mixSeed } from './random.js';
import { KINDS } from './kinds.js';
import { profile, thinking } from './ai/characters.js';
import { faceFor } from './speech.js';
import { ofCard } from './tongue.js';
import { cardName } from './dom.js';
import { createTable } from './ui/table.js';
import { playSound, setTension } from './audio.js';
import { LESSONS, same } from './lesson.js';
import { applyLight } from './lamp.js';
import { addVoices } from './play/voices.js';
import { addDealing } from './play/dealing.js';
import { addTrick, REGRET } from './play/trick.js';
import { addReflexes } from './play/reflexes.js';

const THINK = 750;
const LOOK = 1300; // how long a finished trick stays
const HURRY = 22000;
const TURNED = 2300; // and one whose last card has to be turned over first, whatever the speed
const SEEN = 950; // until a card that's turned over shows its face: css/traces.css
const LANDS = 260; // how long a slammed card is in the air
const CAT = 0.14; // how likely the cat is to try, with each new deal
const GUST = 0.03; // that the wind blows the lamp out, with each new deal
const isLate = () => new Date().getHours() < 5;
const DRUMS = 13000; // before somebody drums on the table

const smallScreen = () => Math.min(innerWidth, innerHeight) < 600;
export const signsOn = () => !!getSettings().signs;
/** Whether the player hasn't said yet, on a screen where the cards are small. */
export const signsHelp = () => getSettings().signs === null && smallScreen();
export const tapsNow = () => getSettings().taps ?? 'one';

// game: { state, people: [null, ...ids by seat], level }
export function startPlay(game, { onChange, onPause, onRound, onTaught, onEnd, onHint, onLast, onRules, onEaten, onStolen, onFeast, onDrunk, onSaid, onMeant, onAdvice, remembers, knowsYou, path, say }) {
  // What its parts know of each other.
  const run = { onChange, onDrunk, game, onAdvice, onSaid, say };
  const { people, level } = game;
  run.state = game.state;
  const kind = KINDS[run.state.game];
  const { Rules } = kind;
  run.timer = null;
  let hurry = null;
  run.paused = false;
  // What's the same for everybody stays the same: no moods there.
  const even = game.daily || game.fixed || game.lesson || game.sent;
  const knows = getSettings().learns && !even && knowsYou ? knowsYou() : null;
  // One of the cards may have a corner turned down. It's worth as much as before.
  const marked = !even && !kind.live && run.state.seed % 6 === 0 ? kind.deck[(run.state.seed >>> 4) % kind.deck.length] : null;
  const profiles = people.map((id) => id && { ...profile(id, level), note: {}, knows: ['hans', 'ileana'].includes(id) ? knows : null });

  const lesson = game.lesson ? LESSONS[game.lesson] : null;

  const table = createTable({
    told: path, kind, people, target: run.state.options.target, size: Math.max(...run.state.hands.map((hand) => hand.length)), onPause, onMove: (step, how) => { if (step.type === 'next') proceed(); else if (step.type === 'finish') finishRound(); else if (lesson || !tooLate(step)) move(step, how); },
    marked, onTally: () => { if (people.includes('hans')) table.speak(people.indexOf('hans'), T.table.tally, 'banuitor', 3600); else onAdvice('hans', T.table.tally); }, onBack: () => run.takeBack(),
    onAsk: () => run.advise(), onHurry: () => run.hurryOn(), onPick: () => run.picked?.(), onHand: () => run.handed?.(),
    // Whether it was a refusal: the same tap may only be in a hurry.
    onRefused: (why) => { if (run.hurryOn()) return false; table.tell(why); say(why); playSound('no'); return true; },
    onToast: () => run.toast(),
    onLast, onRules, onMeant,
    sorts: () => getSettings().sorts || !!game.lesson,
    onEaten: (id, what) => { run.speak(people.indexOf(id), 'gustare'); onEaten(what); },
    onFeast,
    onSpilt: () => { const seat = 1 + Math.floor(Math.random() * (people.length - 1)); table.speak(seat, T.table.spilt[people[seat]], 'ingrijorat', 3000); },
    onStolen: (id) => { run.speak(people.indexOf(id), 'pisica'); onStolen(id); },
  });

  const taps = () => (kind.quick ? 'one' : tapsNow());
  const later = (ms, then) => { clearTimeout(run.timer); run.timer = setTimeout(then, pace(ms)); };
  const seen = () => Rules.view(run.state, 0);
  Object.assign(run, { people, level, even, kind, profiles, table, seen, later, Rules });
  addVoices(run);
  addDealing(run);
  addTrick(run);
  addReflexes(run);
  const { lost, talk } = run;

  const words = lesson && T.lesson.of[game.lesson];
  let told = 0; // how far the lesson has come
  let mine = 0; // and how many of the player's own choices were in it
  const whose = (step) => step.seat ?? run.state.turn;

  // The lesson: what has to be done, and badea Vasile saying why. He goes on
  // saying it until it's done.
  function teach() {
    const text = words.tips[mine];
    table.point(lesson.moves[told]);
    table.speak(people.indexOf('vasile'), text, 'normal', 1e8);
    say(text);
  }

  function draw() {
    // The first round is there to learn the cards by.
    table.el.classList.toggle('signs', signsOn() || (!!game.lesson && signsHelp()));
    table.el.classList.toggle('throws', getSettings().throws);
    table.el.classList.toggle('lesson', !!game.lesson);
    if (!run.looking && !run.waiting()) table.render(seen(), { taps: taps(), showPoints: showsPoints(level), busy: run.paused, ask: run.mayAsk() });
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
    clearTimeout(run.timer);
    clearTimeout(hurry);
    if (run.paused) return;
    const undealt = run.waiting();
    setTension(undealt ? false : kind.tense ? kind.tense(seen()) : run.near());
    if (run.looking) { run.finishTrick(); return; }
    if (undealt) { if (run.dealing) run.handOut(); else run.shuffleAndCut(); return; }
    draw();
    if (run.state.phase === 'over') return;
    if (run.state.phase === 'summary') {
      // The new games tell the result at the table; the others in a dialog.
      if (!kind.solo) later(500, () => { table.hush(); onRound(run.state); });
      return;
    }
    if (lesson) {
      const step = lesson.moves[told];
      if (whose(step) === 0) teach();
      else later(kind.live ? 700 : THINK, () => move(step, { settled: true }));
      return;
    }
    if (kind.live) { run.live(); return; }
    if (run.state.turn === 0) {
      if (hint()) return;
      if (run.state.phase === 'play') say(kind.status(seen(), table.names) || T.table.yourTurn);
      hurry = setTimeout(() => {
        // Áron doesn't mind waiting.
        const bored = people.map((id, i) => i).filter((i) => people[i] && people[i] !== 'aron');
        if (bored.length) {
          const how = ['degete', 'degete', 'scaun', 'sorbi'][Math.floor(Math.random() * 4)]; // fingers, a chair or a sip
          playSound(how);
          if (how === 'degete') table.drum(bored[Math.floor(Math.random() * bored.length)]);
        }
        hurry = setTimeout(() => run.speak(1 + Math.floor(Math.random() * (people.length - 1)), 'grabeste'), HURRY - DRUMS);
      }, DRUMS);
      return;
    }
    const { step, ms } = decide();
    later(run.undo ? Math.max(ms, REGRET / Math.min(1, pace(1))) : ms, () => move(step));
  }

  // What whoever's on turn does, and how long they'd think about it.
  function decide(quick = false) {
    const { turn } = run.state;
    const mind = quick ? { ...profiles[turn], tries: Math.min(24, profiles[turn].tries) } : profiles[turn];
    // A chance of its own for each decision, so a game can be played again.
    const n = run.state.n !== undefined ? run.state.n : run.state.dealNo * 1000 + run.state.tricks.length * 40 + run.state.trick.length * 4 + turn + (run.state.phase === 'bid' ? 500 : 0);
    mind.note.doubt = undefined;
    // They've made up their mind at once, but it's shown after as long as it
    // would have taken. Where it could give a lie away, it only goes by chance.
    const step = kind.chooseMove(Rules.view(run.state, turn), mind, createRandom(mixSeed(run.state.seed ^ 0x5bd1e995, n)));
    // Whoever's out only watches, so the others don't take their time.
    const ms = THINK * thinking(mind.id, kind.tells ? 0.4 : mind.note.doubt, Math.random()) * (run.state.out?.includes(0) ? 0.5 : 1);
    return { step, ms };
  }

  // The others play the round to its end at once, for whoever is out and doesn't
  // want to watch. They think less, or a phone would stand still meanwhile.
  function finishRound() {
    if (run.paused || !kind.watching?.(seen())) return;
    clearTimeout(run.timer);
    run.undo = null;
    while (run.state.phase === 'play') run.state = Rules.apply(run.state, decide(true).step);
    onChange(run.state);
    roundIsOver();
  }

  function proceed() {
    if (lesson) { onTaught(); return; }
    if (run.state.winner !== null) onEnd();
    else nextDeal();
  }

  // A button is still there for a moment after its move is done, and may be
  // touched twice. The second touch means nothing.
  function tooLate(step) {
    try { Rules.apply(run.state, step); return false; } catch (err) { if (/^Not allowed/.test(err.message)) return true; throw err; }
  }

  // hard: it was thrown, and fast. settled: it's in the lesson.
  function move(step, { hard = false, settled = false } = {}) {
    if (run.paused) return;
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
    clearTimeout(run.timer);
    clearTimeout(hurry);
    const before = run.state;
    const seat = step.seat ?? run.state.turn;
    run.state = Rules.apply(run.state, step);
    onChange(run.state);
    run.regret(seat === 0 && step.type === 'card' && !settled && run.mayRegret(before) && run.state.phase !== 'summary' ? before : null);
    let slam = 0;
    // Whether a lie shows, whoever sees it.
    const tell = !!people[seat] && !!kind.tells?.(before, step, Math.random);
    if (kind.live && step.type === 'card') {
      table.pass(seat, run.state.turn);
      playSound('draw');
      run.flinch(step.card, run.state.turn);
    } else if (step.type === 'card') {
      slam = hard ? 2 : run.blow(before, step, seat);
      if (slam === 2) run.thump(LANDS);
      else if (slam) playSound('slam', LANDS / 1000);
      else playSound('card');
      say(T.table.played(table.names[seat], cardName(step.card)));
      const call = run.state.calls?.length > before.calls?.length && run.state.calls.at(-1);
      if (call) {
        const text = T.table.call(call.points, call.suit);
        table.announce(text);
        say(`${table.names[seat]}: ${text}`);
        playSound('call');
        run.speak(seat, 'anunt');
      } else if (slam) run.speak(seat, 'taie');
      const ileana = people.indexOf('ileana');
      if (step.card === marked && seat !== ileana && ileana > 0 && !run.noticed && getSettings().chatter !== 'tace') { run.noticed = true; table.speak(ileana, T.table.marked, 'siret', 3200); }
      const called = kind.called?.(before, run.state, seat, step.card, table.names);
      if (called) { table.announce(called); say(called); }
    } else {
      const { announce, sound, then, moment, say: text = announce } = kind.react(before, run.state, seat, step, table.names);
      // What's on a card that's turned over isn't told before it can be seen.
      const known = kind.show?.(before, run.state)?.turned ? SEEN : 0;
      const tellIt = () => { if (announce) table.announce(announce); if (then) playSound(then); if (text) say(text); };
      clearTimeout(run.reveal);
      if (known) run.reveal = setTimeout(tellIt, known);
      else if (announce) table.announce(announce);
      if (sound === 'pound') run.thump(); else if (sound) playSound(sound);
      if (then && !known) playSound(then, 0.55);
      if (moment) run.speak(seat, moment);
      if (text && !known) say(text);
    }
    const extra = kind.moment?.(before, run.state, seat, step, tell);
    if (extra && !run.speak(seat, extra, tell) && tell) table.look(seat, profiles[seat].gol, 2600);
    const show = kind.show?.(before, run.state);
    if (show) {
      run.looking = show.turned ? { ...show, ms: Math.max(show.ms, TURNED / pace(1)) } : show;
      if (show.turned) playSound('draw', 0.4);
      const then = Rules.view(before, 0);
      if (show.without === 0) then.hand = [];
      if (show.without !== undefined) then.counts = then.counts.map((n, i) => (i === show.without ? 0 : n));
      if (show.laid) run.looking.view = { ...then, turn: -1 };
      else table.render({ ...then, turn: -1, claimer: before.claimer, claim: before.claim ?? step.rank }, { plays: show.plays, turned: show.turned ? show.plays[0].card : null, busy: true, showPoints: showsPoints(level) });
    } else if (run.state.tricks?.length > before.tricks?.length && run.state.dealNo === before.dealNo) {
      const last = run.state.tricks.at(-1);
      run.looking = { to: last.winner, ms: LOOK, gain: kind.solo || Rules.teamOf(last.winner, people.length) ? 0 : run.state.points[0] - before.points[0] };
      // The very last card, lost anyway, comes with its back up and is turned over.
      const dull = run.state.phase === 'summary' && people[seat] && last.winner !== seat && !kind.big([step.card]) && Math.random() < 0.4 ? step.card : null;
      if (dull) { run.looking.ms = Math.max(LOOK, TURNED / pace(1)); playSound('draw', 0.8); }
      run.reactToTrick(last);
      // Points and new cards arrive when the trick is taken, not before.
      const still = Rules.view(before, 0);
      table.render({
        ...still, turn: -1, trump: run.state.trump,
        hand: still.hand.filter((card) => card !== step.card),
        counts: still.counts.map((n, i) => (i === seat && step.card ? n - 1 : n)),
      }, { plays: last.cards, busy: true, showPoints: showsPoints(level), slam, dull });
    } else if (slam) table.render(seen(), { taps: taps(), showPoints: showsPoints(level), busy: true, slam });
    if (run.state.phase === 'summary' && kind.solo && !run.looking) { roundIsOver(); return; }
    carryOn();
  }

  // Where the result is told at the table.
  function roundIsOver() {
    run.hush();
    table.countdown(0);
    const gain = run.state.summary.change[0];
    const good = kind.live ? !gain : gain > 0;
    playSound(gain || kind.live ? (good ? 'good' : 'bad') : 'chalk');
    const after = kind.afterwards?.(run.state);
    if (after) later(700, () => run.speak(after.seat, after.moment));
    draw();
  }

  function nextDeal() {
    const { change } = run.state.summary ?? {};
    if (change) people.forEach((id, seat) => { const mine = change[Rules.teamOf?.(seat, people.length) ?? seat]; lost[seat] = mine < Math.max(...change) ? lost[seat] + 1 : 0; });
    run.moods();
    run.state = Rules.apply(run.state, { type: 'next' });
    onChange(run.state);
    if (run.state.phase === 'over') return;
    table.cleared();
    if (Math.random() < CAT) table.steal();
    else if (!even && getSettings().light === 'aprinsa' && Math.random() < GUST) run.blownOut();
    else if (!even && isLate() && getSettings().chatter !== 'tace' && Math.random() < 0.3) {
      const seat = 1 + Math.floor(Math.random() * (people.length - 1));
      table.speak(seat, T.table.yawns[people[seat]], 'normal', 3000);
    }
    carryOn();
  }

  Object.assign(run, { carryOn, hint, move });

  return {
    el: table.el,
    kind,
    names: table.names,
    sides: table.sides,
    begin() {
      if (!game.lesson && !game.trial && !run.state.dealNo && !(run.state.n ?? run.state.tricks.length + run.state.trick.length)) {
        // Somebody remembers how it went the last time.
        const old = getSettings().chatter !== 'tace' && remembers();
        if (old) onSaid(people[old.seat], old.line);
        if (old) table.speak(old.seat, old.line, old.face, Math.max(3000, pace(3800)));
        else {
          const seat = people.length === 2 ? 1 : 2;
          // They may greet each other first.
          if (people.length === 2 || Math.random() >= 0.5 || !run.speakTo(seat, people.length === 4 && Math.random() < 0.5 ? 3 : 1, 'start')) run.speak(seat, 'start');
        }
      }
      carryOn();
    },
    // Who's glad and who isn't, said while the result is being read.
    afterRound() {
      const now = kind.mood(run.state);
      if (!now) return {};
      const id = people[now.seat];
      const moment = now.glad ? 'runda_buna' : 'runda_rea';
      // The partner may have a word about one card of yours.
      const about = people.length === 4 && now.seat === 2 && getSettings().chatter !== 'tace' && Math.random() < 0.55 && kind.remark?.(run.state);
      if (about) return { id, line: ofCard(id, about.good ? 'bine' : 'rau', about.card), face: about.good ? 'vesel' : 'banuitor' };
      return { id, line: talk(id, moment, getSettings().chatter), face: faceFor(moment) };
    },
    nextDeal,
    pause() { run.paused = true; clearTimeout(run.reveal); run.hurried = null; run.picked = null; run.handed = null; table.dealing(false); clearTimeout(run.aside); clearTimeout(run.timer); clearTimeout(hurry); run.hush(); table.countdown(0); },
    // Playing again without carrying on yet: the next step comes from elsewhere.
    free() { run.paused = false; },
    resume() {
      if (!run.paused) return;
      run.paused = false;
      if (run.looking) { run.looking = null; table.cleared(); }
      carryOn();
    },
    redraw: draw,
    stop() { run.paused = true; clearTimeout(run.reveal); clearTimeout(run.lit); applyLight(); clearTimeout(run.aside); clearTimeout(run.timer); clearTimeout(hurry); run.hush(); table.destroy(); },
  };
}

