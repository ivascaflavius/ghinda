// flow/files.js
// What's been won is only here, so it can be kept in a file, and now and then
// that's said.

import { T } from '../text.js';
import { gamesPlayed, getSettings, saveSettings } from '../settings.js';
import { h } from '../dom.js';
import * as Progress from '../progress.js';
import { notice } from '../ui/notice.js';
import { app } from '../app.js';
import { over, render } from '../view.js';
import { say } from '../tell.js';

const KEEP_EACH = 25;
export function remindToSave() {
  const played = gamesPlayed();
  if (played - getSettings().kept < KEEP_EACH) return;
  saveSettings({ kept: played });
  notice({ picture: 'images/icons/raboj.webp', title: T.records.keep, text: T.records.keepNote, ms: 9000, say, onclick: saveFile });
}

export function saveFile() {
  saveSettings({ kept: gamesPlayed() });
  const url = URL.createObjectURL(new Blob([Progress.packUp()], { type: 'application/json' }));
  h('a', { href: url, download: 'ghinda.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function chooseFile() {
  const input = h('input', { type: 'file', accept: '.json,application/json' });
  input.onchange = async () => {
    app.unpacked = Progress.unpack(await input.files[0].text());
    app.problem = app.unpacked ? null : T.records.bad;
    if (app.unpacked) over('replace'); else render();
  };
  input.click();
}
