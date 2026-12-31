import test from 'node:test';
import assert from 'node:assert/strict';
import { backAction, backWatcher, createNavigation } from '../js/navigation.js';

test('Back takes one step, and only leaves from the cover', () => {
  const back = (screen, dialog = null) => backAction({ screen, dialog });
  assert.equal(back('cover'), 'exit');
  assert.equal(back('cover', 'settings'), 'close-dialog');
  assert.equal(back('chest'), 'cover');
  assert.equal(back('origin'), 'cover');
  assert.equal(back('looks'), 'origin');
  assert.equal(back('setup'), 'chest');
  assert.equal(back('end'), 'chest');
  assert.equal(back('map'), 'chest');
  assert.equal(back('targ'), 'map');
  assert.equal(back('sezatoare'), 'cover');
  assert.equal(back('locks'), 'setup');
  assert.equal(back('play'), 'pause');
  assert.equal(back('play', 'pause'), 'resume');
  assert.equal(back('play', 'hint'), 'close-dialog');
  assert.equal(back('play', 'round'), 'pause');
});

test('on Android, Back is heard without anything added to the history', () => {
  const made = [];
  class Watcher { constructor() { made.push(this); } destroy() { this.gone = true; } }
  let now = { screen: 'cover', dialog: null };
  const did = [];
  const nav = createNavigation({ Watcher, where: () => now, act: (what) => { did.push(what); now = { screen: what === 'cover' ? 'cover' : now.screen, dialog: null }; nav.refresh(); } });
  nav.refresh();
  assert.equal(made.length, 0, 'on the bare cover Back leaves');
  now = { screen: 'cover', dialog: 'settings' };
  nav.refresh();
  nav.refresh();
  assert.equal(made.length, 1);
  made[0].onclose();
  assert.deepEqual(did, ['close-dialog']);
  assert.equal(made.length, 1);
  now = { screen: 'chest', dialog: 'settings' };
  nav.refresh();
  made[1].onclose(); // the dialog closes, and the chest still has something behind it
  made[2].onclose();
  assert.deepEqual(did, ['close-dialog', 'close-dialog', 'cover']);
  assert.equal(made.length, 3);
  now = { screen: 'cover', dialog: 'about' };
  nav.refresh();
  now = { screen: 'cover', dialog: null }; // closed by its button
  nav.refresh();
  assert.ok(made[3].gone);
  const view = (userAgent) => ({ CloseWatcher: Watcher, navigator: { userAgent } });
  assert.equal(backWatcher(view('Linux; Android 16')), Watcher);
  assert.equal(backWatcher(view('Macintosh')), null);
});
