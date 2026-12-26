// share.js
// Sends a result: the share menu on a phone, a copy on a computer. Call it
// straight from the tap, since browsers refuse after a wait.

/** Returns 'shared', 'copied', 'cancelled' or 'failed'. */
export async function share({ title, text, url }, { nav = navigator, touch = matchMedia('(pointer: coarse)').matches } = {}) {
  if (touch && nav.share) {
    try {
      await nav.share({ title, text, url });
      return 'shared';
    } catch (err) { if (err.name === 'AbortError') return 'cancelled'; }
  }
  try {
    await nav.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch (err) { return 'failed'; }
}
