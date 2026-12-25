// speech.js
// Which line somebody says. None comes back until the others have been said.

import { T } from './text.js';

// How often they speak at ordinary moments. Big ones are always said.
const OFTEN = { tace: 0, molcom: 0.34, slobod: 0.75 };
const ALWAYS = ['start', 'anunt', 'inchide', 'runda_buna', 'runda_rea', 'castiga', 'pierde'];

// The face that goes with a moment, for those who have been drawn with it.
const FACES = {
  licitez: 'siret', anunt: 'siret', taie: 'siret', inchide: 'siret', ia: 'vesel', bravo: 'vesel', runda_buna: 'vesel', castiga: 'vesel',
  pierde_mana: 'ingrijorat', runda_rea: 'ingrijorat', pierde: 'ingrijorat', grabeste: 'banuitor',
};
const ALL = ['vesel', 'ingrijorat', 'banuitor', 'siret'];
export const DRAWN = { florea: ALL, vasile: ALL, ileana: ['ingrijorat', 'banuitor', 'siret'] };
export const faceFor = (id, moment) => (DRAWN[id]?.includes(FACES[moment]) ? FACES[moment] : 'normal');
export const portrait = (id, face = 'normal') => `images/people/${id}-${face}.webp`;

export function createSpeech(random = Math.random) {
  const said = {};
  return function line(id, moment, chatter) {
    const chance = OFTEN[chatter];
    if (!chance || (!ALWAYS.includes(moment) && random() > chance)) return null;
    const all = T.people[id].lines[moment];
    const key = `${id}.${moment}`;
    if (!said[key]?.length) said[key] = [...all].sort(() => random() - 0.5);
    return said[key].pop();
  };
}

// Words worth explaining in a line, with what they mean.
export function rareWords(text) {
  const found = text.toLowerCase().match(/[a-záăâîșț]+/g) ?? [];
  return [...new Set(found)].filter((word) => Object.hasOwn(T.words, word)).map((word) => [word, T.words[word]]);
}
