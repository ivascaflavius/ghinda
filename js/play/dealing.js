// play/dealing.js
// From the shuffle until the cards are picked up.

import { T } from '../text.js';
import { getSettings, pace } from '../settings.js';
import { createRandom, mixSeed } from '../random.js';
import { pack } from '../games/pack.js';
import { playSound } from '../audio.js';
import { DEALT_AGAIN } from '../sent.js';

const PACKET = 130; // between one packet of cards and the next
const PICKED_UP = 260; // the cards are in the hand as they came, and are looked at before they're put in order
const LOOKED = 1100; // how long the cards lie face down, unless they're picked up sooner
const GLIMPSE = 0.3; // how likely it is that the card where the pack was cut is seen
const OOPS = 0.035; // that Florea turns one over while dealing
// How quickly each of them deals.
const DEALING = { florea: 0.72, vasile: 1.5, patru: 0.95, ileana: 0.85, hans: 1.3, aron: 1.1 };

export function addDealing(run) {
  const { people, seen, table, game, kind, later, Rules, onChange, say, profiles, even } = run;
  let mixed = -1; // the deal that was last shuffled for
  run.dealing = false; // the cards are on their way from the pack
  run.aside = null; // what's said a little later, by the way
  run.picked = null; // picks up the cards that lie face down
  run.handed = null; // the player deals: gives the next packet
  let oops = -1; // the deal in which one was turned over already

  // The cards aren't dealt yet, as far as anybody at the table knows.
  const waiting = () => ['bid', 'bet', 'play'].includes(run.state.phase) && (run.state.cut === null || run.dealing);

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
      const then = game.sent?.cuts[run.state.dealNo] ?? 0;
      run.state = then === DEALT_AGAIN ? dealtAgain(run.state) : Rules.cut(run.state, then);
      onChange(run.state);
      run.carryOn();
      return;
    }
    const { dealer } = run.state;
    const cutter = (dealer + people.length - 1) % people.length;
    const tellAll = (text) => { table.tell(text); say(text); };
    const size = kind.cutTo?.(run.state) ?? kind.deck.length;
    const decide = (at) => {
      const cut = () => {
        run.state = Rules.cut(run.state, at);
        run.dealing = true;
        onChange(run.state);
        run.carryOn();
      };
      table.ask(null);
      // The card where it was cut may be seen, by whoever is quick.
      const whole = at && size === kind.deck.length && !kind.live && Math.random() < GLIMPSE ? pack(kind.deck, { ...run.state, cut: 0 }) : null;
      table.deck(at ? 'cutting' : 'knocked', cutter, whole?.[at - 1]);
      if (whole && people.includes('ileana') && Math.random() < 0.6) run.aside = setTimeout(() => { if (!run.paused) table.speak(people.indexOf('ileana'), T.table.glimpsed(whole[at - 1]), 'siret', 2600); }, pace(1000));
      tellAll((at ? T.table.cuts : T.table.knocks)(table.names[cutter], cutter === 0));
      playSound(at ? 'cut' : 'knuckles');
      later(at ? 900 : 650, cut);
    };
    drawDealing();
    const again = mixed === run.state.dealNo; // back from a pause
    mixed = run.state.dealNo;
    table.deck(again ? '' : 'mixing', dealer);
    if (!again) {
      tellAll(T.table.shuffles(table.names[dealer], dealer === 0));
      playSound('shuffle');
    }
    later(again ? 200 : 850, () => {
      table.deck('', cutter);
      if (cutter === 0) {
        if (run.hint('cut')) return;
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
        const random = createRandom(mixSeed(run.state.seed ^ 0x3c6ef372, run.state.dealNo));
        decide(random() < 0.15 + profiles[cutter].pumn * 0.7 ? 0 : 3 + Math.floor(random() * (size - 6)));
      });
    });
  }

  const dealtAgain = (now) => Rules.cut({ ...now, seed: mixSeed(now.seed, 7717 + now.dealNo) }, 0);

  // Packets go round from the one after the dealer. A hand shows its cards a
  // little after they've left the pack.
  function handOut() {
    const { dealer } = run.state;
    const left = [...seen().counts];
    const packets = [];
    (typeof kind.packets === 'function' ? kind.packets(run.state) : kind.packets ?? []).forEach((size) => {
      for (let i = 1; i <= people.length; i++) {
        const seat = (dealer + i) % people.length;
        const n = Math.min(size, left[seat]);
        if (n) { packets.push({ seat, n }); left[seat] -= n; }
      }
    });
    const counts = people.map(() => 0);
    const turned = people[dealer] === 'florea' && oops !== run.state.dealNo && !even && !kind.live && !kind.cutTo && packets.length > 3 && Math.random() < OOPS ? 2 : -1;
    let at = 0;
    const next = () => {
      const landed = packets[at - 2];
      if (landed) counts[landed.seat] += landed.n;
      if (at >= packets.length + 2 || !packets.length) {
        table.deck(null);
        drawDealing(counts);
        // They lie face down until they're picked up.
        const take = () => {
          run.picked = null;
          clearTimeout(run.timer);
          table.turnUp();
          playSound('draw');
          later(PICKED_UP + 200, () => { run.dealing = false; run.carryOn(); });
        };
        if (!counts[0]) { later(PICKED_UP, () => { run.dealing = false; run.carryOn(); }); return; }
        run.picked = take;
        later(LOOKED, take);
        return;
      }
      drawDealing(counts);
      const going = packets[at];
      if (going && turned === at) {
        // One lands face up, so they're dealt again.
        oops = run.state.dealNo;
        table.pass(dealer, going.seat, 1, { style: people[dealer], card: run.state.hands[going.seat][0] });
        playSound('card');
        table.speak(dealer, T.table.oops, 'ingrijorat', 2200);
        later(2100, () => {
          run.state = dealtAgain(run.state);
          onChange(run.state);
          table.cleared();
          playSound('shuffle');
          later(700, handOut);
        });
        return;
      }
      if (going) { table.pass(dealer, going.seat, going.n, { style: people[dealer] }); playSound('draw'); }
      at++;
      if (!run.handed || at >= packets.length) later(PACKET * (DEALING[people[dealer]] ?? 1), next);
    };
    drawDealing();
    table.deck('', dealer);
    const mineToDeal = dealer === 0 && getSettings().deals && packets.length > 0;
    table.tell(mineToDeal ? T.table.dealThem : packets.length ? T.table.dealing(table.names[dealer], dealer === 0) : '');
    if (!mineToDeal) { later(320, next); return; }
    table.dealing(true);
    run.handed = () => { if (run.paused || at >= packets.length) return; clearTimeout(run.timer); next(); if (at >= packets.length) { run.handed = null; table.dealing(false); } };
  }

  Object.assign(run, { waiting, handOut, shuffleAndCut });
}
