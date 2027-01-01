// flow/choices.js
// What the player chose before sitting down.

import { getOptions, getSettings, saveSettings } from '../settings.js';
import { KINDS } from '../kinds.js';
import { IDS } from '../ai/characters.js';
import { houseAt } from '../hosts.js';
import { app } from '../app.js';

// What was last chosen, or at somebody's house, what they play by.
export function optionsNow() {
  const kind = KINDS[app.chosen];
  const { hosts, partner } = getSettings();
  return { ...kind.Rules.DEFAULTS, ...getOptions(app.chosen), ...(hosts ? houseAt(partner, kind) : {}) };
}

// The other language, in its own name for itself. Not a flag: that's a country.
export const speak = (tongue) => { saveSettings({ language: tongue }); location.reload(); };
// Somebody from the same place is the first to play with.
export function settle(id) { saveSettings({ from: id, ...(IDS.includes(id) ? { partner: id } : {}) }); }
