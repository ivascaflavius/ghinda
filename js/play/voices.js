// play/voices.js
// What everybody does besides playing: what they say, how hard they put a card
// down, and how they take what happens.

import { T } from '../text.js';
import { getSettings, pace } from '../settings.js';
import { createRandom, mixSeed } from '../random.js';
import { IDS, moodOf, profile } from '../ai/characters.js';
import { createSpeech, faceFor } from '../speech.js';
import { advice, toThem } from '../tongue.js';
import { playSound } from '../audio.js';
import { applyLight } from '../lamp.js';

const NEAR = 0.6; // of the way to the target, from where every blow counts

export function addVoices(run) {
  const { people, even, profiles, level, onDrunk, game, kind, seen, table, onAdvice, onSaid, Rules, say } = run;
  run.lit = null; // the lamp is lit again
  const talk = createSpeech();
  const lost = people.map(() => 0); // rounds in a row
  let glasses = 0;
  run.noticed = false;
  let laughed = false;
  function moods() {
    if (even) return;
    profiles.forEach((one, seat) => { if (one) one.curaj = Math.min(1, Math.max(0, profile(one.id, level).curaj + moodOf(one.id, { lost: lost[seat], glasses }))); });
  }

  // The glasses were tapped.
  function toast() {
    if (run.paused) return false;
    playSound('clink');
    glasses++;
    moods();
    speak(1 + Math.floor(Math.random() * (people.length - 1)), 'noroc');
    onDrunk(people.filter(Boolean));
    return true;
  }

  // Somebody who isn't playing looks over the shoulder. They see one hand only.
  const idle = IDS.filter((id) => !people.includes(id));
  const watcher = idle[run.state.seed % idle.length];
  // Where results are compared everybody plays alone.
  const mayAsk = () => getSettings().chibit && !game.daily && !game.fixed && !game.lesson && !game.sent && !kind.live && !run.paused && run.state.turn === 0 && ['bid', 'bet', 'play'].includes(run.state.phase);
  function advise() {
    if (!mayAsk() || run.looking || run.waiting()) return;
    const view = seen();
    const best = kind.chooseMove(view, profile(watcher, level), createRandom(mixSeed(run.state.seed ^ 0x9e3779b9, (run.state.n ?? run.state.dealNo * 100 + view.tricks.length * 5) + 77)));
    table.advise(best.type === 'card' ? best.card : null);
    onAdvice(watcher, advice(watcher, T.chibit.would(run.state.game, best, view)));
  }

  function speak(seat, moment, tell = false) {
    const id = people[seat];
    if (!id || game.lesson) return false;
    const line = talk(id, moment, getSettings().chatter);
    if (line) onSaid(id, line);
    if (line) table.speak(seat, line, tell ? profiles[seat].gol : faceFor(moment), Math.max(2600, pace(3400)));
    return !!line;
  }

  // To somebody else at the table, by the name they go by between them.
  function speakTo(seat, other, what) {
    const line = people[other] && !game.lesson && getSettings().chatter !== 'tace' && toThem(people[seat], what, people[other]);
    if (!line) return false;
    onSaid(people[seat], line);
    table.speak(seat, line, what === 'luat' ? 'ingrijorat' : 'vesel', Math.max(2600, pace(3400)));
    return true;
  }

  // The last rounds, when somebody may soon have won.
  const near = () => !kind.solo && Math.max(...run.state.score) >= run.state.options.target * NEAR;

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

  // What a card does to the face of whoever gets it.
  function flinch(card, to) {
    const { id, curaj } = profiles[to] ?? {};
    if (!id) return;
    if (card === Rules.POPA && id !== 'aron' && Math.random() < 0.6) table.look(to, 'ingrijorat', 1100);
    else if (Rules.mostAlike(run.state.hands[to]) === 3 && Math.random() < curaj * 0.6) table.look(to, 'vesel', 1100);
  }

  function reactToTrick({ cards, winner }) {
    say(T.table.takes(table.names[winner]));
    if (!kind.big(cards.map((p) => p.card))) return;
    if (Math.random() < 0.6) playSound('foiala', 0.3); // nobody sits still at that
    // Nobody has ever heard Áron laugh twice in an evening.
    if (people[winner] === 'aron' && !laughed && getSettings().chatter !== 'tace' && Math.random() < 0.05) { laughed = true; table.speak(winner, T.table.laugh, 'vesel', 2600); return; }
    const lost = cards.find(({ seat, card }) => seat !== 0 && Rules.teamOf(seat, people.length) !== Rules.teamOf(winner, people.length) && kind.fat(card));
    if (lost && Math.random() < 0.5) { if (Math.random() >= 0.4 || !speakTo(lost.seat, winner, 'luat')) speak(lost.seat, 'pierde_mana'); }
    else if (winner !== 0) speak(winner, 'ia');
    else if (people.length === 4) speak(2, 'bravo');
  }

  // Dark for a moment, until somebody finds the matches. Nothing is saved.
  function blownOut() {
    document.documentElement.classList.add('out');
    playSound('fitil');
    const seat = 1 + Math.floor(Math.random() * (people.length - 1));
    table.speak(seat, T.table.blownOut[people[seat]], 'ingrijorat', 2600);
    run.lit = setTimeout(() => { applyLight(); playSound('fitil'); }, 2800);
  }

  Object.assign(run, { advise, toast, speak, speakTo, mayAsk, near, flinch, blow, thump, reactToTrick, moods, blownOut, lost, talk });
}
