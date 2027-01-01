// main.js
// Where it starts: puts the screens and dialogs in place, listens to the page
// and draws the first screen. A game itself runs in play.js, the words are in
// text.js.

import { APP_VERSION } from './version.js';
import { language, T } from './text.js';
import { getSettings, saveSettings } from './settings.js';
import { backAction } from './navigation.js';
import { startKeys } from './keys.js';
import { canGoFull, isFull, setFull, startFullscreen } from './whole.js';
import { keepAwake, preventAccidents, watchTouches } from './phone.js';
import { fetchFirstSounds, setMusic, startAudio, updateSound } from './audio.js';
import * as Updates from './updates.js';
import { boot, fetchedSoFar } from './boot.js';
import * as Dev from './dev.js';
import { watchPresses } from './ui/press.js';
import { notice } from './ui/notice.js';
import { isDay } from './daily.js';
import { decode } from './sent.js';
import { app } from './app.js';
import { dialogs, go, open, over, pause, render, screens } from './view.js';
import { say } from './tell.js';
import { loadGame, today } from './flow/saved.js';
import { makeRoom } from './ui/paper.js';
import coverScreens from './screens/cover.js';
import chestScreens from './screens/chest.js';
import setupScreens from './screens/setup.js';
import gatheringScreens from './screens/gathering.js';
import locksScreens from './screens/locks.js';
import endScreens from './screens/end.js';
import helpDialogs from './dialogs/help.js';
import settingsDialogs from './dialogs/settings.js';
import recordsDialogs from './dialogs/records.js';
import museumDialogs from './dialogs/museum.js';
import packDialogs from './dialogs/pack.js';
import aboutDialogs from './dialogs/about.js';
import lessonsDialogs from './dialogs/lessons.js';
import roundDialogs from './dialogs/round.js';
import gameDialogs from './dialogs/game.js';
import albumDialogs from './dialogs/album.js';

Object.assign(screens, coverScreens, chestScreens, setupScreens, gatheringScreens, locksScreens, endScreens);
Object.assign(dialogs, helpDialogs, settingsDialogs, recordsDialogs, museumDialogs, packDialogs, aboutDialogs, lessonsDialogs, roundDialogs, gameDialogs, albumDialogs);
app.game = loadGame(app.chosen);

addEventListener('resize', makeRoom);
addEventListener('load', fetchFirstSounds);

document.documentElement.lang = language;
document.documentElement.dataset.version = APP_VERSION; // for errors.js
window.addEventListener('app-broken', () => { app.play?.stop(); keepAwake(0); setMusic(null); });
preventAccidents();
watchTouches();
startFullscreen(() => { if (app.dialog === 'settings' || app.screen === 'cover') render(); });
startAudio();
Dev.startDev(fetchedSoFar);
// Android takes the drawn pages away from an app that isn't looked at, and all of
// them are drawn again when its bars come over the game. What can be seen goes
// first then, and a dialog hidden under another one only after it.
let drawnAgain;
const list = document.documentElement.classList;
function seenAgain() {
  clearTimeout(drawnAgain);
  drawnAgain = setTimeout(() => { if (!document.hidden && document.hasFocus()) list.remove('unseen'); }, 700);
}
function drawLess() {
  clearTimeout(drawnAgain);
  list.add('unseen');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) drawLess(); else seenAgain(); });
addEventListener('blur', drawLess);
addEventListener('focus', seenAgain);
watchPresses();
addEventListener('pointerdown', () => { if (list.contains('unseen')) seenAgain(); }, { capture: true, passive: true });
addEventListener('resize', () => { drawLess(); seenAgain(); });
// Not on 'blur', which also fires for a select, the developer tools or a
// click on another window.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!app.dialog) pause(); } else if (app.screen === 'cover') Updates.lookForUpdate();
});
startKeys({
  where: () => ({ screen: app.screen, dialog: app.dialog }),
  act: {
    m: () => { saveSettings({ muted: !getSettings().muted }); updateSound(); notice({ picture: 'images/setari/fara.webp', title: T.keys.sound, text: getSettings().muted ? T.keys.off : T.keys.on, ms: 1600, reply: true, say }); if (app.dialog) render(); },
    f: () => { if (canGoFull()) setFull(!isFull()); },
    '?': () => { if (app.dialog === 'keys') open(null); else if (app.dialog) over('keys'); else open('keys'); },
  },
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  e.preventDefault(); // or a keyboard on Android would go back twice
  if (app.dialog && app.dialog !== 'round') open(null); else if (app.screen === 'play') pause(); else if (app.screen !== 'cover') go(backAction({ screen: app.screen, dialog: null }));
});
window.addEventListener('resize', () => app.play?.redraw());
await boot(() => { if (app.seen === 'cover' && app.screen === 'cover' && !app.dialog) render(); });
// Somebody was sent a game of the day. It's taken out of the address, so a
// reload doesn't open it again.
const asked = new URLSearchParams(location.search);
const [day, code] = [asked.get('zi'), asked.get('joc')];
if (day !== null || code !== null) {
  history.replaceState(history.state, '', location.pathname);
  if (day && isDay(day) && day <= today()) { app.dailyDay = day; app.dialog = 'daily'; }
  app.sent = code && decode(code);
  if (app.sent) app.dialog = 'given';
}
render();
