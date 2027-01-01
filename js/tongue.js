// tongue.js
// How people at the table talk: as anybody would ('deloc'), with a little of the
// place in it ('vorba', the lines as they are in ro.js and en-people.js), or as
// they do at home ('toata'): the dialect with its words explained, Hungarian for
// Áron, German for Hans, and in English Romanian for the others. Or like that
// too, with what it means told only by a tap ('singur').

import { NATIVE, NOW_AND_THEN, TONGUES } from './text/native.js';
import { PLAIN, PLAIN_WITH } from './text/plain.js';
import { T, TEXTS, language } from './text.js';
import { rareWords } from './lexicon.js';
import { getSettings } from './settings.js';

const FOREIGN = language !== 'ro';
/** Whether somebody has a language that isn't the one of the game. */
export const hasTongue = (id) => id in TONGUES || FOREIGN;

// All that somebody says that isn't put together with a card or a number.
const linesOf = (text, id) => ({ ...text.people[id].lines, casca: [text.table.yawns[id]], bezna: [text.table.blownOut[id]], ...(id === 'ileana' ? { semn: [text.table.marked] } : {}) });
const nativeOf = (id) => NATIVE[id] ?? linesOf(TEXTS.ro, id);

// Where a line of theirs is. Two that are the same mean the same.
const places = Object.fromEntries(Object.keys(T.people).map((id) => [id, new Map(Object.entries(linesOf(T, id)).flatMap(([moment, lines]) => lines.map((line, i) => [line, [moment, i]])))]));
const bare = (text) => text.replace(/^Hát(\.\.\.|,) (.)/, (all, dots, first) => first.toUpperCase());
const plain = (id, moment, i, line) => PLAIN[language][id]?.[`${moment}.${i}`] ?? bare(line);

/** How somebody says a line: { text }, and with it, if it needs saying, what it
 *  means, or hidden, if that's only told when asked. lang: when it's all in
 *  another language than the game. */
export function spoken(id, line, how = getSettings().tongue) {
  if (how === 'singur') { const { means, ...said } = spoken(id, line, 'toata'); return means ? { ...said, hidden: means } : said; }
  const [moment, i] = (line && places[id]?.get(line)) || [];
  if (how === 'deloc') return { text: moment ? plain(id, moment, i, line) : line };
  if (how === 'toata') {
    if (moment && hasTongue(id)) {
      const text = nativeOf(id)[moment][i];
      const means = plain(id, moment, i, line);
      return text === means ? { text } : { text, means, lang: TONGUES[id] ?? 'ro' };
    }
    const words = line ? rareWords(line) : [];
    return words.length ? { text: line, means: words.map(([word, meaning]) => `${word} = ${meaning}`).join(', ') } : { text: line };
  }
  const word = NOW_AND_THEN[id]?.[moment]?.[i];
  if (!word) return { text: line };
  const said = [word].flat()[0];
  return { text: Array.isArray(word) ? said : `${said} ${line}`, means: `${said.replace(/[.!]$/, '').toLowerCase()} = ${T.native.words[said]}` };
}

const asked = (what, id) => (getSettings().tongue === 'deloc' && PLAIN_WITH[language][what][id]) || {};
/** What they say with a number or a card in it. */
export const remembered = (id) => ({ ...T.people[id].tine, ...asked('tine', id) });
/** What somebody says to another one at the table, by the name they have for
 *  them. Null where they'd speak a language of their own, which has no such line. */
export function toThem(id, what, other) {
  const { tongue } = getSettings();
  const who = T.address.calls[id]?.[other];
  if (!who || (['toata', 'singur'].includes(tongue) && hasTongue(id))) return null;
  // Said plainly everybody has their name, or the word from the books.
  const name = tongue === 'deloc' ? (language === 'ro' ? who.replace('domnu\'', 'domnule') : who) : who;
  return ((tongue === 'deloc' && PLAIN_WITH[language][what]?.[id]) || T.address[what][id])(name);
}
export const ofCard = (id, how, card) => { const line = asked('mate', id)[how]; return line ? line(T.theCard(card)) : T.mateSays[id][how](card); };
export const advice = (id, what) => { const line = asked('chibit', id); return typeof line === 'function' ? line(what) : T.chibit.says[id](what); };
