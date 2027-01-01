// Draws art/share.jpg, the picture at the top of the README and the one shown
// when the link is shared: the cover, with its title as in the game.
//     node tools/make_share.mjs
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const data = (file, type) => `data:${type};base64,${readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url))).toString('base64')}`;
const [W, H] = [1280, 640];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: Arhaic; src: url(${data('fonts/arhaic-romanesc.woff2', 'font/woff2')}); }
  @font-face { font-family: Alegreya; font-weight: 700; src: url(${data('fonts/alegreya-sans-latin-ext-700-normal.woff2', 'font/woff2')}); unicode-range: U+100-24F; }
  @font-face { font-family: Alegreya; font-weight: 700; src: url(${data('fonts/alegreya-sans-latin-700-normal.woff2', 'font/woff2')}); unicode-range: U+0-FF; }
  body { margin: 0; width: ${W}px; height: ${H}px; position: relative; overflow: hidden; color: #fbf1d6; background: url(${data('art/coperta/cover-wide.jpg', 'image/jpeg')}) 100% 62% / 1280px auto; }
  body::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgb(24 14 6 / .84), rgb(24 14 6 / .5) 30%, transparent 52%), linear-gradient(rgb(24 14 6 / .6), transparent 42%); }
  header { position: absolute; left: 44px; top: 30px; }
  h1 { margin: 0; display: flex; align-items: center; gap: 20px; font: 400 148px/1.05 Arhaic; -webkit-text-stroke: .022em currentcolor; text-shadow: 0 3px 10px rgb(0 0 0 / .65); }
  h1 img { height: 186px; filter: drop-shadow(0 0 10px rgb(255 205 120 / .4)) drop-shadow(0 3px 6px rgb(0 0 0 / .65)); }
  p { margin: 14px 0 0 6px; font: 700 36px/1.2 Alegreya; text-shadow: 0 2px 6px #000; }
</style><header><h1><img src="${data('images/ghinda.webp', 'image/webp')}">Ghindă</h1><p>Jocuri de cărți din Ardeal și Banat</p></header>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: fileURLToPath(new URL('../art/share.jpg', import.meta.url)), type: 'jpeg', quality: 88 });
await browser.close();
