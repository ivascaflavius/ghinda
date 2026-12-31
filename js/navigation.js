// navigation.js
// The Back button and back swipe. Android's Chrome tells the page about Back by
// itself (CloseWatcher), so there nothing is added to the history: every step
// added made it take a picture of the page, just as a dialog was opening.
// Elsewhere one extra history entry (the guard) sits on top while there's
// something to go back to; Back uses it up instead of leaving. On the bare main
// menu there's neither, so Back leaves as normal.

// What Back should do. Pure, so every screen can be tested.
export function backAction({ screen, dialog }) {
  if (dialog === 'pause') return 'resume';
  // The result of a round has to be answered: there's nothing behind it.
  if (dialog === 'round') return 'pause';
  if (dialog) return 'close-dialog';
  return { play: 'pause', cover: 'exit', chest: 'cover', origin: 'cover', looks: 'origin', targ: 'map', sezatoare: 'cover', locks: 'setup' }[screen] ?? 'chest';
}

/** Only on Android: elsewhere it's the Escape key, which the game hears itself. */
export const backWatcher = (view = window) => (/Android/.test(view.navigator.userAgent) && view.CloseWatcher) || null;

// where() -> { screen, dialog }; act(action) performs it.
export function createNavigation({ where, act, Watcher = null, history, target }) {
  return Watcher ? watching({ where, act, Watcher }) : guarding({ where, act, history, target });
}

function watching({ where, act, Watcher }) {
  let watcher = null; // each hears Back once
  function refresh() {
    const wanted = backAction(where()) !== 'exit';
    if (wanted && !watcher) {
      watcher = new Watcher();
      watcher.onclose = () => { watcher = null; act(backAction(where())); refresh(); };
    } else if (!wanted && watcher) {
      const old = watcher;
      watcher = null;
      old.onclose = null;
      old.destroy();
    }
  }
  return { refresh };
}

function guarding({ where, act, history = window.history, target = window }) {
  let guarded = false;
  let removing = false;

  // Call whenever the screen or dialog changes.
  function refresh() {
    if (removing) return; // popstate will call back
    const wanted = backAction(where()) !== 'exit';
    if (wanted && !guarded) {
      history.pushState({ guard: true }, '');
      guarded = true;
    } else if (!wanted && guarded) {
      removing = true;
      history.back();
    }
  }

  target.addEventListener('popstate', () => {
    guarded = false;
    if (removing) removing = false;
    else {
      const action = backAction(where());
      if (action !== 'exit') act(action);
    }
    refresh();
  });

  return { refresh };
}
