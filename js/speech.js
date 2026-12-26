// speech.js
// Which line somebody says. None comes back until the others have been said.

import { T } from './text.js';

// How often they speak at ordinary moments. Big ones are always said.
const OFTEN = { tace: 0, molcom: 0.34, slobod: 0.75 };
const ALWAYS = ['start', 'anunt', 'inchide', 'ultima', 'acuza', 'prins', 'bate', 'noroc', 'runda_buna', 'runda_rea', 'castiga', 'pierde', 'gustare', 'pisica'];

// The face that goes with a moment.
const FACES = {
  licitez: 'siret', anunt: 'siret', taie: 'siret', inchide: 'siret', ia: 'vesel', bravo: 'vesel', runda_buna: 'vesel', castiga: 'vesel',
  ultima: 'siret', bate: 'vesel', noroc: 'vesel', gustare: 'vesel', pisica: 'ingrijorat', acuza: 'banuitor', prins: 'ingrijorat',
  pierde_mana: 'ingrijorat', runda_rea: 'ingrijorat', pierde: 'ingrijorat', grabeste: 'banuitor',
};
export const DRAWN = ['vesel', 'ingrijorat', 'banuitor', 'siret'];
export const faceFor = (moment) => FACES[moment] ?? 'normal';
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
  const found = text.toLowerCase().match(/[a-záéüăâîșț]+/g) ?? [];
  return [...new Set(found)].filter((word) => Object.hasOwn(T.words, word)).map((word) => [word, T.words[word]]);
}
