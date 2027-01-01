// What every browser test needs: a server, pages with a clock of their own, and
// the checks that hold on every screen.
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
const root = new URL('../..', import.meta.url);
export const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    const file = await readFile(new URL(`.${path === '/' ? '/index.html' : path}`, root));
    res.writeHead(200, { 'content-type': TYPES[extname(path) || '.html'] ?? 'text/plain' }).end(file);
  } catch (err) { res.writeHead(404).end(); }
}).listen(0);
export const ADDRESS = `http://localhost:${server.address().port}/`;
export const OUT = new URL('../out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

export const SIZES = [[320, 568, 1], [360, 640, 1], [390, 844, 1], [568, 320, 1], [780, 360, 1], [744, 1133, 1], [1133, 744, 1], [1366, 650, 0], [1920, 960, 0], [2560, 1080, 0], [3440, 1440, 0]];
export const problems = [];
export const jobs = []; // each has pages of its own, so they can run side by side
export const job = (name, run) => jobs.push({ name, run });
export const failed = (name, err) => problems.push(`${name}: ${err.message.split('\n').slice(0, 4).join(' | ')} ${err.stack.match(/\w+\.mjs:\d+/g)}`);
export const browser = await chromium.launch();

// Every button has to be inside the window, uncovered and big enough.
const check = (touch) => {
  const bad = [];
  const top = document.querySelector('#overlay .sheet') ?? document.querySelector('#app');
  const wide = document.documentElement.scrollWidth;
  if (wide > innerWidth) bad.push(`the page is ${wide} wide`);
  for (const el of top.querySelectorAll('button, a, summary, h1, h2, .box, .slate')) {
    const box = el.getBoundingClientRect();
    if (!box.width || el.closest('[aria-hidden="true"]') || el.closest('.scroll, .many')?.contains(el) || getComputedStyle(el).visibility === 'hidden') continue;
    const name = `"${(el.getAttribute('aria-label') || el.textContent).slice(0, 30)}"`;
    const held = el.classList.contains('held'); // tilted, so its corner may dip below the edge a little
    if (held && innerWidth > innerHeight && !el.classList.contains('off') && box.bottom > innerHeight + 4) bad.push(`${name} is cut off by ${Math.round(box.bottom - innerHeight)} px`);
    if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || (!held && box.bottom > innerHeight + 1)) bad.push(`${name} is outside`);
    if (touch && el.matches('button, a') && !held && (box.width < 43 || box.height < 43)) bad.push(`${name} is ${Math.round(box.width)}x${Math.round(box.height)}`);
    if (el.matches('button:not(.held), a')) {
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (el.matches('.bubble') && hit?.closest('.panel')) continue; // a question goes before talk
      if (!el.contains(hit) && !hit?.contains(el)) bad.push(`${name} is covered by ${hit?.className || hit?.tagName}`);
    }
  }
  // Buttons in twos: one that's left over takes the whole row.
  for (const group of top.querySelectorAll('.ways, .links, .pairs .row, .choices .row')) {
    const boxes = [...group.children].map((el) => el.getBoundingClientRect()).filter((box) => box.width);
    const last = boxes.at(-1);
    const beside = (box) => boxes.filter((one) => Math.abs(one.top - box.top) < 4).length;
    if (boxes.length > 2 && beside(boxes[0]) === 2 && beside(last) === 1 && last.width < boxes[0].width * 1.8) bad.push(`"${group.lastElementChild.textContent.slice(0, 20)}" is alone in half a row`);
  }
  // What people need to see: nothing at the table lies over it.
  const over = (a, b) => { const [p, q] = [a.getBoundingClientRect(), b.getBoundingClientRect()]; return p.width && q.width && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3; };
  const said = (el) => `.${[...el.classList].join('.')}`;
  const seen = [...top.querySelectorAll('.strip li, .backs.open .card, .status:not(:empty), .slate, .box, .words .tag, .words .led')].filter((el) => getComputedStyle(el).visibility !== 'hidden');
  const lying = [...top.querySelectorAll('.asker, .panel, .bubble, .words .dealer, .taken')].filter((el) => getComputedStyle(el).visibility !== 'hidden');
  seen.forEach((el) => lying.forEach((on) => { if (!on.contains(el) && !el.closest('.seat')?.contains(on) && over(el, on) || (on.matches('.bubble') && el.closest('.seat')?.contains(on) && over(el, on))) bad.push(`${said(el)} is under ${said(on)}`); }));
  // On its side a table has room for the food beside the hand.
  if (innerWidth > innerHeight) [...top.querySelectorAll('.props .prop:not(.laba)')].forEach((el) => [...top.querySelectorAll('.held, .asker, .words .dealer')].forEach((on) => { if (over(el, on)) bad.push(`${said(el)} is under ${said(on)}`); }));
  // What can be seen of each card has to be wide enough for a finger.
  const hand = [...top.querySelectorAll('.held')];
  hand.slice(1).forEach((card, i) => {
    const seen = card.getBoundingClientRect().left - hand[i].getBoundingClientRect().left;
    const sameRow = Math.abs(card.offsetTop - hand[i].offsetTop) < 10; // a big hand goes on two
    if (sameRow && seen < (hand.length > 7 ? 32 : 40)) bad.push(`only ${Math.round(seen)} px of a card shows`);
  });
  return bad;
};

// Styles move by the real clock: whatever has an end is taken there, instead of
// waiting for it. Twice, since the end of one may begin another.
export const settle = async () => {
  for (let i = 0; i < 2; i++) {
    document.getAnimations().forEach((one) => { if (Number.isFinite(one.effect?.getComputedTiming().endTime)) one.finish(); });
    await new Promise((done) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = done; port2.postMessage(0); });
  }
};

// The same chances every time, so what fails here fails again when it's looked
// into. SEED=2 is another run altogether.
const SEED = Number(process.env.SEED ?? 1);
const chances = (seed) => {
  let a = seed * 7919;
  Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};

export async function open(width, height, touch, settings = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const where = `${width}x${height}`;
  page.on('pageerror', (err) => problems.push(`${where}: ${err.stack}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${where}: ${m.text()}`); });
  // A clock we move ourselves, so a game takes seconds.
  await page.clock.install();
  await page.addInitScript(chances, SEED * 100 + (width % 97));
  await page.addInitScript((s) => { if (!localStorage.getItem('ghinda.settings.v1')) localStorage.setItem('ghinda.settings.v1', JSON.stringify(s)); }, { language: 'ro', ...settings });
  await page.goto(ADDRESS);
  await page.locator('.screen').waitFor(); // the loading screen comes first
  await page.evaluate(() => document.fonts.ready);
  const look = async (name) => {
    await page.clock.runFor(700);
    await page.locator('.screen.coming').waitFor({ state: 'detached' }); // its pictures are still on the way
    await page.evaluate(settle);
    const bad = await page.evaluate(check, !!touch);
    if (bad.length || process.env.SHOTS) await page.screenshot({ path: `${OUT}${where}-${name}.png` });
    bad.forEach((b) => problems.push(`${where} ${name}: ${b}`));
  };
  return { page, context, look };
}

// Some days the cat is on the stool, and goes back to the chest when touched.
export const catHome = async (page) => { if (await page.locator('.stool > .pisica').count()) await page.locator('.stool > .pisica').click(); };
export const press = (page, name) => page.getByRole('button', { name, exact: true }).click();

// Goes on until it's the player's turn or a dialog opens.
export async function wait(page) {
  for (let i = 0; i < 200; i++) {
    const now = await page.evaluate(() => {
      if (document.querySelector('.broken')) return 'broken';
      if (document.querySelector('#overlay .sheet')) return [...document.querySelector('#overlay .sheet').classList].at(-1);
      if (document.querySelector('.screen.end')) return 'end';
      if (document.querySelector('.of-popa') && document.querySelector('.held.can')) return 'card';
      if (document.querySelector('.panel:not([hidden]) .btn:enabled') && !(document.querySelector('.of-popa') && document.querySelector('.panel .big'))) return 'bid';
      return document.querySelector('.held.can') ? 'card' : null;
    });
    if (now) return now;
    await page.clock.runFor(250);
  }
  throw new Error('nothing happens any more');
}

export async function playOn(page, until = 'end', look = null) {
  const looked = new Set();
  for (let i = 0; i < 900; i++) {
    const now = await wait(page);
    if (look && !looked.has(now)) { looked.add(now); await look(now); }
    if (now === until) return;
    if (now === 'hint') await page.locator('#overlay').getByRole('button', { name: /^(Am înțeles|Got it)$/ }).click();
    else if (now === 'round') await page.locator('#overlay .sheet .foot button').click();
    else if (now === 'bid') {
      const next = page.locator('.panel .red:not(.big)');
      if (until === 'round' && await next.count() && await page.locator('.panel .btn').count() === 1) return;
      const bids = page.locator('.panel .plaque:enabled');
      const others = page.locator('.panel .btn:enabled');
      const pass = page.locator('.panel .pass');
      const kind = await page.evaluate(() => (document.querySelector('.panel .red:not(.big)') ? 'red' : document.querySelector('.panel').className.trim()));
      if (look && !looked.has(kind)) { looked.add(kind); await look(kind); }
      if (i % 3 && await bids.count()) await bids.nth(i % await bids.count()).click();
      else await (await pass.count() ? pass : others.last()).click();
    } else if (now === 'card' && i % 9 === 8 && await page.locator('.actions button').count()) {
      if (look && !looked.has('actions')) { looked.add('actions'); await look('actions'); }
      await page.locator('.actions button').first().click();
    } else if (now === 'card') {
      // At Popa prostu' the clock may have passed a card on in the meantime.
      const card = await page.evaluate(() => document.querySelector('.held.can')?.dataset.card);
      if (!card) continue;
      const one = page.locator(`.held[data-card="${card}"]`);
      // The part that shows, clear of the slanted edge.
      const box = await one.boundingBox({ timeout: 1000 }).catch(() => null);
      if (!box) continue;
      const position = { x: box.width * 0.27, y: box.height * 0.3 };
      if (!await one.click({ position, force: true, timeout: 2000 }).then(() => true, () => one.count().then((n) => { if (n) throw new Error(`${card} can't be tapped`); }))) continue;
      if (await one.count() && await one.evaluate((el) => el.classList.contains('lifted'))) await one.click({ position, force: true });
      await page.clock.runFor(60);
    } else throw new Error(now);
  }
  throw new Error(`never reached: ${until}`);
}

// From the chest to a table.
export async function begin(page, name, look = null, options = []) {
  if (name === 'Popa') await page.locator('.stool:not(.ghost)').click();
  else await page.locator('.drawer .plate').getByText(name, { exact: true }).click();
  // On a phone the choices are folded away.
  const brief = page.locator(".brief[aria-expanded='false']");
  if (look) await look(`${name}-brief`);
  if ((options.length || look) && await brief.isVisible()) await brief.click();
  // The one that's chosen already has a tick before its name.
  for (const option of options) { const el = page.locator('.setup .choice').filter({ hasText: new RegExp(`^${option}$`) }).first(); if (await el.getAttribute('aria-pressed') === 'false') await el.click(); }
  if (look) await look(`${name}-setup`);
  await page.locator('#app .foot .red').click();
}
