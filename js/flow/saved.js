// flow/saved.js
// Which game is on the table, and where each kind is kept.

import { load, save, saveSettings } from '../settings.js';
import { KINDS } from '../kinds.js';
import { IDS, LEVELS } from '../ai/characters.js';
import { dayOf } from '../daily.js';
import { app } from '../app.js';

export const FAIR = 'game.nunta.v1'; // from when it was a wedding
export const EVENING = 'game.sezatoare.v1';
export const DAILY = 'game.zi.v1';
export const SENT = 'game.trimis.v1';
export const ORDER = Object.keys(KINDS); // of the stalls at the fair, one game at each

export function placeOf(id) { return id === 'cruce' ? 'game.v1' : `game.${id}.v1`; }

export function loadGame(id, from = placeOf(id)) {
  const saved = load(from);
  const kind = KINDS[id];
  const fine = saved?.state?.game === id && saved.people?.length === kind.seats(saved.state.options) && saved.state.hands?.length === saved.people.length
    && saved.people.slice(1).every((who) => IDS.includes(who)) && Object.hasOwn(LEVELS, saved.level);
  return fine && saved.state.phase !== 'over' ? { ...saved, slot: from } : null;
}

export function choose(id) {
  app.chosen = id;
  app.choosing = false;
  saveSettings({ last: id });
  app.game = loadGame(id);
}

export const mixed = (list) => [...list].sort(() => Math.random() - 0.5);
// guest: whoever was asked to the table. In teams they sit across from the player.
export function seat(count, guest, others = mixed(IDS.filter((id) => id !== guest))) {
  const [a, b] = others;
  return { 2: [null, guest], 3: [null, guest, a], 4: [null, a, guest, b] }[count];
}

// The game of the day: the same cards and people for everybody.
export const today = () => dayOf(new Date());
export const atDaily = () => app.game?.slot === DAILY;

// At the fair: seven stalls with a short game at each. Everybody has one, and
// at the last stands whoever lost to you the most and wants to win it back.
export const atFair = () => app.game?.slot === FAIR;

// Once a week: three short games, the same for everybody. One that's begun is
// finished, even if a new week has started since.
export const atEvening = () => app.game?.slot === EVENING;

// What somebody said was told in the player's own language.
export function explained() {
  if (!app.game?.alone) return;
  app.game = { ...app.game, alone: false };
  if (app.game.slot && loadGame(app.game.state.game, app.game.slot)) save(app.game.slot, app.game);
}
