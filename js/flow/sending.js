// flow/sending.js
// A game or a result, sent to somebody.

import { T } from '../text.js';
import * as Progress from '../progress.js';
import { gameOf } from '../daily.js';
import { share } from '../share.js';
import { DEALT_AGAIN, encode } from '../sent.js';
import { app } from '../app.js';
import { render } from '../view.js';

// What was done to the pack so far, round by round.
export function cutsOf({ cuts, state: before }, state) {
  if (!cuts || state.cut === null) return cuts;
  const next = [...cuts];
  if (state.seed !== before.seed) next[state.dealNo] = DEALT_AGAIN;
  else if (before.cut === null || next[state.dealNo] === undefined) next[state.dealNo] = state.cut;
  return next;
}
export const codeOf = ({ sent: from, cuts, seed, level, people, state }) => (from ? encode(from) : cuts && encode({ id: state.game, level, seed, people, options: state.options, cuts: Array.from(cuts, (cut) => cut ?? 0) }));
export async function sendGame(code, name) {
  const url = `${location.origin}${location.pathname}?joc=${code}`;
  const text = T.sent.message(name);
  const how = await share({ title: T.title, text, url });
  app.shared = how === 'copied' ? T.daily.copied : how === 'failed' ? `${text} ${url}` : null;
  render();
}
export async function sendDaily() {
  const { result } = Progress.getDays();
  const how = await share({ title: T.title, text: T.daily.message(result.day, T.games[gameOf(result.day).game].name, result.text), url: `${location.origin}${location.pathname}?zi=${result.day}` });
  app.shared = how === 'copied' ? T.daily.copied : how === 'failed' ? `${T.daily.message(result.day, T.games[gameOf(result.day).game].name, result.text)} ${location.origin}${location.pathname}?zi=${result.day}` : null;
  render();
}
