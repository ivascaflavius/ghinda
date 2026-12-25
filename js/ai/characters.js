// characters.js
// Who sits at the table, and how each of them plays. From 0 to 1.
//   curaj: how high they bid; memorie: how well they remember what was played

export const PEOPLE = {
  florea: { curaj: 0.85, memorie: 0.65 },
  vasile: { curaj: 0.2, memorie: 0.75 },
  patru: { curaj: 0.7, memorie: 0.6 },
  ileana: { curaj: 0.5, memorie: 1 },
  hans: { curaj: 0.4, memorie: 0.95 },
  aron: { curaj: 0.3, memorie: 0.85 },
};
export const IDS = Object.keys(PEOPLE);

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
  return { curaj: person.curaj, memorie: 1 - (1 - person.memorie) * (1 - memorie) * 1.5 - (1 - memorie) * 0.6, ...rest };
}
