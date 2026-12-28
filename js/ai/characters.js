// characters.js
// Who sits at the table, and how each of them plays. From 0 to 1.
//   curaj: how high they bid; memorie: how well they remember what was played;
//   bluf: how easily they lie; react: milliseconds before they notice a knock;
//   pumn: how easily they bang a card on the table; gol: the face that gives them away when they lie

export const PEOPLE = {
  florea: { curaj: 0.85, memorie: 0.65, bluf: 0.85, react: 420, pumn: 0.6, gol: 'vesel' },
  vasile: { curaj: 0.2, memorie: 0.75, bluf: 0.25, react: 760, pumn: 0.1, gol: 'ingrijorat' },
  patru: { curaj: 0.7, memorie: 0.6, bluf: 0.6, react: 560, pumn: 0.5, gol: 'siret' },
  ileana: { curaj: 0.5, memorie: 1, bluf: 0.5, react: 380, pumn: 0.25, gol: 'siret' },
  hans: { curaj: 0.4, memorie: 0.95, bluf: 0.35, react: 620, pumn: 0, gol: 'ingrijorat' },
  aron: { curaj: 0.3, memorie: 0.85, bluf: 0.45, react: 500, pumn: 0.15, gol: 'banuitor' },
};
export const IDS = Object.keys(PEOPLE);

// How quickly each of them makes up their mind.
export const TEMPO = { florea: 0.72, vasile: 1.15, patru: 0.95, ileana: 0.8, hans: 1.05, aron: 1.35 };

/** How long they think, as a part of the usual: next to nothing when there's
 *  only one card to give, and longer the closer the choice. chance: 0 to 1. */
export const thinking = (id, doubt, chance) => (doubt === null ? 0.5 + chance * 0.25 : (0.7 + (doubt ?? 0.4) * 0.75 + chance * 0.45) * TEMPO[id]);

/** What an evening does to somebody's courage: lost: rounds lost in a row, by
 *  their side; glasses: how often there was a toast. */
export function moodOf(id, { lost = 0, glasses = 0 }) {
  const sour = Math.min(2, Math.max(0, lost - 1)); // one lost round is nothing yet
  return { patru: 0.12, florea: 0.05, vasile: -0.1, hans: -0.04 }[id] * sour + (id === 'florea' ? Math.min(3, glasses) * 0.05 : 0) || 0;
}

// The level changes what they remember and how long they think it over, never
// the cards they get.
export const LEVELS = {
  usor: { memorie: 0.45, tries: 5, slips: 0.22 },
  mediu: { memorie: 0.85, tries: 30, slips: 0.04 },
  greu: { memorie: 1, tries: 180, slips: 0 },
};

export function profile(id, level) {
  const person = PEOPLE[id];
  const { memorie, ...rest } = LEVELS[level];
  return { ...person, id, level, memorie: 1 - (1 - person.memorie) * (1 - memorie) * 1.5 - (1 - memorie) * 0.6, ...rest };
}
