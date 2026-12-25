// Opens the real page at many sizes, checks that nothing is cut off, and plays
// a whole game by tapping. Pictures of what failed go to tests/out.
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
const root = new URL('..', import.meta.url);
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    const file = await readFile(new URL(`.${path === '/' ? '/index.html' : path}`, root));
    res.writeHead(200, { 'content-type': TYPES[extname(path) || '.html'] ?? 'text/plain' }).end(file);
  } catch (err) { res.writeHead(404).end(); }
}).listen(0);
const ADDRESS = `http://localhost:${server.address().port}/`;
const OUT = new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const SIZES = [[320, 568, 1], [360, 640, 1], [390, 844, 1], [568, 320, 1], [780, 360, 1], [744, 1133, 1], [1133, 744, 1], [1366, 650, 0], [1920, 960, 0], [2560, 1080, 0]];
const problems = [];
const browser = await chromium.launch();

// Every button has to be inside the window, uncovered and big enough.
const check = (touch) => {
  const bad = [];
  const top = document.querySelector('#overlay .sheet') ?? document.querySelector('#app');
  const wide = document.documentElement.scrollWidth;
  if (wide > innerWidth) bad.push(`the page is ${wide} wide`);
  for (const el of top.querySelectorAll('button, a, summary, h1, h2, .box, .slate')) {
    const box = el.getBoundingClientRect();
    if (!box.width || el.closest('.scroll')?.contains(el) || getComputedStyle(el).visibility === 'hidden') continue;
    const name = `"${(el.getAttribute('aria-label') || el.textContent).slice(0, 30)}"`;
    const held = el.classList.contains('held'); // the hand may dip below the edge a little
    if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || (!held && box.bottom > innerHeight + 1)) bad.push(`${name} is outside`);
    if (touch && el.matches('button, a') && !held && (box.width < 43 || box.height < 43)) bad.push(`${name} is ${Math.round(box.width)}x${Math.round(box.height)}`);
    if (el.matches('button:not(.held), a')) {
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (!el.contains(hit) && !hit?.contains(el)) bad.push(`${name} is covered by ${hit?.className || hit?.tagName}`);
    }
  }
  // What can be seen of each card has to be wide enough for a finger.
  const hand = [...top.querySelectorAll('.held')];
  hand.slice(1).forEach((card, i) => {
    const seen = card.getBoundingClientRect().left - hand[i].getBoundingClientRect().left;
    if (seen < 40) bad.push(`only ${Math.round(seen)} px of a card shows`);
  });
  return bad;
};

async function open(width, height, touch, settings = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const where = `${width}x${height}`;
  page.on('pageerror', (err) => problems.push(`${where}: ${err.stack}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${where}: ${m.text()}`); });
  // A clock we move ourselves, so a game takes seconds.
  await page.clock.install();
  await page.addInitScript((s) => { if (!localStorage.getItem('ghinda.settings.v1')) localStorage.setItem('ghinda.settings.v1', JSON.stringify(s)); }, settings);
  await page.goto(ADDRESS);
  await page.evaluate(() => document.fonts.ready);
  const look = async (name) => {
    await page.clock.runFor(700);
    await new Promise((done) => { setTimeout(done, 350); }); // styles move by the real clock
    const bad = await page.evaluate(check, !!touch);
    if (bad.length || process.env.SHOTS) await page.screenshot({ path: `${OUT}${where}-${name}.png` });
    bad.forEach((b) => problems.push(`${where} ${name}: ${b}`));
  };
  return { page, context, look };
}

const press = (page, name) => page.getByRole('button', { name, exact: true }).click();

// Goes on until it's the player's turn or a dialog opens.
async function wait(page) {
  for (let i = 0; i < 200; i++) {
    const now = await page.evaluate(() => {
      if (document.querySelector('.broken')) return 'broken';
      if (document.querySelector('.sheet')) return [...document.querySelector('.sheet').classList].at(-1);
      if (document.querySelector('.screen.end')) return 'end';
      if (document.querySelector('.panel:not([hidden])')) return 'bid';
      return document.querySelector('.held.can') ? 'card' : null;
    });
    if (now) return now;
    await page.clock.runFor(250);
  }
  throw new Error('nothing happens any more');
}

async function playOn(page, until = 'end', look = null) {
  const looked = new Set();
  for (let i = 0; i < 900; i++) {
    const now = await wait(page);
    if (look && !looked.has(now)) { looked.add(now); await look(now); }
    if (now === until) return;
    if (now === 'hint') await press(page, 'Am înțeles');
    else if (now === 'round') await page.locator('.sheet .foot button').click();
    else if (now === 'bid') {
      const bids = page.locator('.panel .plaque:enabled');
      await (i % 3 && await bids.count() ? bids.first() : page.locator('.panel .pass')).click();
    } else if (now === 'card' && i % 9 === 8 && await page.locator('.actions button').count()) {
      if (look && !looked.has('actions')) { looked.add('actions'); await look('actions'); }
      await page.locator('.actions button').first().click();
    } else if (now === 'card') {
      const card = await page.locator('.held.can').first().getAttribute('data-card');
      const one = page.locator(`.held[data-card="${card}"]`);
      // The part that shows, clear of the slanted edge.
      const box = await one.boundingBox();
      const position = { x: box.width * 0.27, y: box.height * 0.3 };
      await one.click({ position, force: true });
      if (await one.count() && await one.evaluate((el) => el.classList.contains('lifted'))) await one.click({ position, force: true });
      await page.clock.runFor(60);
    } else throw new Error(now);
  }
  throw new Error(`never reached: ${until}`);
}

// From the chest to a table.
async function begin(page, name, look = null, options = []) {
  await page.locator('.drawer', { hasText: name }).first().click();
  for (const option of options) await press(page, option);
  if (look) await look(`${name}-setup`);
  await page.locator('.foot .red').click();
}

for (const [width, height, touch] of SIZES) {
  try {
    const { page, context, look } = await open(width, height, touch, { chatter: 'slobod' });
    await look('cover');
    for (const name of ['Cum se joacă', 'Setări', 'Despre']) { await press(page, name); await look(name); await press(page, 'Închide'); }
    await press(page, 'No, dă!');
    await look('origin');
    await page.locator('.place').nth(4).click();
    await look('chest');
    for (const [name, options] of [['Cruce', []], ['Șeptic', ['patru, pe echipe']], ['Șeptic', ['doi']], ['Șaizeci și șase', []]]) {
      const label = `${name}${options[0] ?? ''}`.slice(0, 10);
      await begin(page, name, look, options);
      await playOn(page, 'round', (what) => look(`${label}-${what}`));
      await page.goBack();
      await press(page, 'La ladă');
    }
    await look('chest-going');
    await context.close();
  } catch (err) { problems.push(`${width}x${height}: ${err.message.split('\n')[0]}`); }
}

// Whole games on a phone, turned, reloaded and left halfway.
for (const name of ['Cruce', 'Șeptic', 'Șaizeci și șase']) {
  try {
    const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'other', partner: 'aron' });
    await press(page, 'No, dă!');
    await begin(page, name);
    await playOn(page, 'round');
    const score = await page.locator('.chalk').textContent();
    await page.reload();
    await press(page, `Continuă partida: ${name}`);
    await wait(page);
    if (await page.locator('.chalk').textContent() !== score) problems.push(`${name}: the score changed after a reload`);
    await page.locator('.sheet .foot button').click();
    await wait(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await look(`${name}-turned`);
    await page.goBack();
    if (!await page.getByRole('dialog', { name: 'Pauză' }).count()) problems.push('Back does not pause');
    await look(`${name}-pause`);
    await page.goBack();
    if (await page.getByRole('dialog').count()) problems.push('Back does not carry on');
    await page.setViewportSize({ width: 390, height: 844 });
    await playOn(page, 'end');
    await look(`${name}-end`);
    await press(page, 'Încă una');
    await wait(page);
    await context.close();
  } catch (err) { problems.push(`a whole game of ${name}: ${err.message.split('\n')[0]}`); }
}

await browser.close();
server.close();
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
console.log(`Fine at ${SIZES.length} sizes, and a whole game of each played.`);
