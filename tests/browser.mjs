// Opens the real page at many sizes, checks that nothing is cut off, and plays
// a whole game by tapping. Pictures of what failed go to tests/out.
//
//     node tests/browser.mjs                 all of it, several at once
//     node tests/browser.mjs --shard=1/3     a third of it, as the workflow does
//     node tests/browser.mjs --only=fair     only what has this in its name
//     SHOTS=1 node tests/browser.mjs         a picture of every screen
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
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

const SIZES = [[320, 568, 1], [360, 640, 1], [390, 844, 1], [568, 320, 1], [780, 360, 1], [744, 1133, 1], [1133, 744, 1], [1366, 650, 0], [1920, 960, 0], [2560, 1080, 0], [3440, 1440, 0]];
const problems = [];
const jobs = []; // each has pages of its own, so they can run side by side
const job = (name, run) => jobs.push({ name, run });
const failed = (name, err) => problems.push(`${name}: ${err.message.split('\n').slice(0, 4).join(' | ')} ${err.stack.match(/browser.mjs:\d+/g)}`);
const browser = await chromium.launch();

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
const settle = async () => {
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

async function open(width, height, touch, settings = {}) {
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
const catHome = async (page) => { if (await page.locator('.stool > .pisica').count()) await page.locator('.stool > .pisica').click(); };
const press = (page, name) => page.getByRole('button', { name, exact: true }).click();

// Goes on until it's the player's turn or a dialog opens.
async function wait(page) {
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

async function playOn(page, until = 'end', look = null) {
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
async function begin(page, name, look = null, options = []) {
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

for (const [width, height, touch] of SIZES) {
  job(`${width}x${height}`, async () => {
    const { page, context, look } = await open(width, height, touch, { chatter: 'slobod', light: ['zi', 'aprinsa', 'stinsa'][SIZES.findIndex(([w]) => w === width) % 3] });
    await look('cover');
    for (const name of ['Cum se joacă', 'Setări', 'Despre']) { await press(page, name); await look(name); if (name === 'Setări') for (const part of ['Înfățișare', 'Sunet și vorbă', 'La masă']) { await press(page, part); await look(part); } await press(page, 'Închide'); }
    await press(page, 'Partida zilei'); await look('daily'); await press(page, 'Închide');
    await press(page, 'Despre'); await press(page, 'De știut'); await look('note'); await press(page, 'Închide'); const wide = await page.locator('#overlay :is(.newer, .to-history) > .btn').evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().width))); if (new Set(wide).size !== 1) problems.push(`${width}x${height} the last buttons in About are ${wide} wide`); await press(page, 'Istoricul versiunilor'); await look('history'); await press(page, 'Închide'); await press(page, 'Locuri și oameni'); await look('region'); if (await page.locator('#overlay .tab').count() !== 3) problems.push(`${width}x${height} the places are not a leaf of the map`); await press(page, 'Închide'); await press(page, 'Închide');
    await press(page, 'No, dă!');
    await look('origin');
    await page.locator('.spot').nth(4).click();
    await look('looks');
    await press(page, 'No, dă!');
    await look('chest');
    for (const [name, options] of [['Cruce', ['patru, pe echipe']], ['Cruce', ['doi']], ['Cruce', ['trei']], ['Șeptic', ['patru, pe echipe']], ['Șeptic', ['trei']], ['Șeptic', ['doi']], ['Șaizeci și șase', []], ['Șeptic american', ['patru']], ['Șeptic american', ['trei']], ['Douăzeci și unu', ['patru']], ['Minți!', ['patru']], ['Popa', []]]) {
      const label = `${name}${options[0] ?? ''}`.slice(0, 10);
      await begin(page, name, look, options);
      await playOn(page, 'round', (what) => look(`${label}-${what}`));
      await page.goBack();
      await press(page, 'La ladă');
    }
    await look('chest-going');
    // What's on the chest can be seen everywhere but on the lowest screens, and the stool is no toy beside it.
    await catHome(page);
    const kept = await page.evaluate(() => { const [cat, stool, drawer] = ['.on-lid .pisica', '.stool', '.drawer'].map((one) => document.querySelector(one).getBoundingClientRect()); return [cat.width, cat.top, stool.width / drawer.width]; });
    if (!(width > height && width < 700) && (!kept[0] || kept[1] < -4)) problems.push(`${width}x${height} the cat is not on the chest: ${kept}`);
    if (width >= 1200 && kept[2] < 0.6) problems.push(`${width}x${height} the stool is too small: ${kept}`);
    await press(page, 'Recorduri'); await look('records'); await page.locator('#overlay .sheet').getByText('Răbojul').click(); await look('tally'); await press(page, 'Închide');
    await press(page, 'Harta');
    await look('map');
    await page.locator('.spot').nth(2).click();
    await look('visit');
    // On a large screen it's on the page beside the map instead.
    if (await page.locator('.sheet.visit').count()) await press(page, 'Închide'); else if (width < 1200) problems.push(`${width}x${height} the place doesn't open`);
    for (const leaf of ['Locuri', 'Vorbe']) { await press(page, leaf); await look(leaf); if (leaf === 'Locuri') { await press(page, 'Sudul Ardealului'); await look('land'); if (await page.locator('.lands li').count() !== 3 || await page.locator('.tour .exhibit').count() !== 6) problems.push(`${width}x${height} something is missing on Hans's page`); } }
    await context.close();
  });
}

// The other language, as far as it goes: the start, the dialogs and a round of Cruce.
for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [780, 360, 1], [744, 1133, 1], [1366, 650, 0]]) {
  job(`English ${width}x${height}`, async () => {
    const { page, context, look } = await open(width, height, touch, { language: 'en', hints: false, from: 'hans' });
    await look('en-cover');
    if (await page.evaluate(() => document.documentElement.lang) !== 'en') problems.push('the page does not say it is in English');
    for (const name of ['How to play', 'Settings', 'About']) { await press(page, name); await look(`en-${name}`); if (name === 'Settings') for (const part of ['Looks', 'Sound & talk']) { await press(page, part); await look(`en-${part}`); } await press(page, 'Close'); }
    await press(page, 'Game of the day'); await look('en-daily'); await press(page, 'Close');
    await press(page, 'No, dă!'); await look('en-chest');
    await press(page, 'Cruce'); await look('en-setup');
    await page.locator('#app .foot .red').click();
    await playOn(page, 'round', (what) => look(`en-${what}`));
    await look('en-round');
    await page.goBack();
    await look('en-paused');
    await press(page, 'To the chest');
    for (const name of ['Șeptic', 'Șaizeci și șase', 'Șeptic american', 'Douăzeci și unu', 'Minți!', 'Popa prostu']) {
      if (name === 'Popa prostu') await page.locator('.stool .sit').click(); else await press(page, name);
      const label = `en-${name.replaceAll(' ', '_')}`;
      await look(`${label}-setup`);
      await page.locator('#app .foot .red').click();
      await playOn(page, 'round', (what) => look(`${label}-${what}`));
      await page.goBack();
      await press(page, 'To the chest');
    }
    await press(page, 'Records'); await look('en-records'); await page.locator('#overlay .tab').nth(1).click(); await look('en-tally'); await press(page, 'Close');
    await press(page, 'Map'); await look('en-map');
    for (const leaf of ['Places', 'Words']) { await press(page, leaf); await look(`en-${leaf}`); }
    await press(page, 'Close');
    await page.goBack();
    await press(page, 'Română');
    await page.getByRole('button', { name: 'Setări', exact: true }).waitFor();
    await context.close();
  });
}
// Chrome and Windows both have a setting for larger letters. What's written on a
// picture has to stay on it.
job('very large letters', async () => {
  const { page, context } = await open(1138, 565, false);
  await page.evaluate(() => { document.documentElement.style.fontSize = '24px'; });
  const off = () => page.evaluate(() => [...document.querySelectorAll('.sheet-of, .calendar')].filter((leaf) => {
    const { height } = leaf.querySelector('img').getBoundingClientRect();
    const letters = parseFloat(leaf.matches('.sheet-of') ? getComputedStyle(leaf, '::after').fontSize : getComputedStyle(leaf.querySelector('b')).fontSize);
    return letters > height * 0.45;
  }).map((leaf) => leaf.className));
  const bad = await off();
  await page.getByRole('button', { name: 'Partida zilei' }).click();
  await page.locator('.calendar').waitFor();
  bad.push(...await off());
  if (bad.length) problems.push(`very large letters: the day does not fit on ${bad.join(', ')}`);
  await context.close();
});
job('the first language', async () => {
  for (const [locale, timezoneId, wanted] of [['en-GB', 'Europe/London', 'en'], ['en-US', 'Europe/Bucharest', 'ro'], ['ro-RO', 'Europe/Rome', 'ro'], ['de-DE', 'Europe/Berlin', 'en']]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale, timezoneId });
    const page = await context.newPage();
    await page.goto(ADDRESS);
    await page.locator('.screen.cover').waitFor();
    const lang = await page.evaluate(() => document.documentElement.lang);
    if (lang !== wanted) problems.push(`${locale} in ${timezoneId} gets ${lang}`);
    await context.close();
  }
});

// Whole games on a phone, turned, reloaded and left halfway.
for (const name of ['Cruce', 'Șeptic', 'Șaizeci și șase']) {
  job(`a whole game of ${name}`, async () => {
    const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'other', partner: 'aron' });
    await press(page, 'No, dă!');
    await begin(page, name);
    await playOn(page, 'round');
    const score = await page.locator('.chalk').textContent();
    await page.reload();
    await press(page, `Continuă partida: ${name}`);
    await wait(page);
    if (await page.locator('.chalk').textContent() !== score) problems.push(`${name}: the score changed after a reload`);
    await page.locator('#overlay .sheet .foot button').click();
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
    if (await page.locator('.end .board').count() !== 1) problems.push(`${name}: no slate at the end`);
    if (await page.evaluate(() => { const all = [...document.querySelectorAll('.end .number')]; return all.length && !all.some((el) => el.style.visibility !== 'hidden'); })) problems.push(`${name}: no numbers on the slate`);
    if (await page.evaluate(() => { const [a, b] = ['.lines', '.plot'].map((one) => document.querySelector(one).clientHeight); return a !== b; })) problems.push(`${name}: the lines are cut off`);
    await look(`${name}-end`);
    await press(page, 'Încă una');
    await wait(page);
    await context.close();
  });
}

// The new games to their end, on a phone.
for (const [name, options] of [['Șeptic american', ['doi']], ['Douăzeci și unu', ['patru', 'una']], ['Minți!', ['trei']], ['Popa', ['P O']], ['Popa', ['tihnit, fără ceas', 'P O']]]) {
  job(`a whole game of ${name}`, async () => {
    const { page, context, look } = await open(360, 740, 1, { speed: 'iute', hints: false, from: 'hans', chatter: 'slobod' });
    await press(page, 'No, dă!');
    await begin(page, name, null, options);
    await playOn(page, 'end');
    await look(`${name}-${options.at(-1)}-end`.replaceAll(' ', '_'));
    await context.close();
  });
}

// With everything won: another back, a table outdoors, and the whole fair.
job('the fair', async () => {
  const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'patru', place: 'ileana', back: 'aron', level: 'usor' });
  await page.evaluate(() => localStorage.setItem('ghinda.wins.v1', JSON.stringify({ florea: 3, vasile: 3, patru: 3, ileana: 4, hans: 3, aron: 3 })));
  await page.reload();
  await press(page, 'No, dă!');
  await press(page, 'Harta');
  await look('map-won');
  await press(page, 'Târgul');
  await look('fair');
  if (await page.locator('.stalls li').count() !== 7) problems.push('not seven stalls at the fair');
  await press(page, 'Hai la prima masă');
  for (let i = 0; i < 7; i++) {
    await wait(page);
    if (i === 0) { await look('placed'); await page.setViewportSize({ width: 1366, height: 700 }); await look('placed-wide'); await page.setViewportSize({ width: 390, height: 844 }); }
    if (i === 2) {
      await page.goBack();
      await press(page, 'La ladă');
      await press(page, 'Târgul: masa 3 din 7');
      await press(page, 'Hai la masă');
    }
    await playOn(page, 'end');
    if (i === 0 || i === 6) await look(`fair-${i + 1}`);
    if (i < 6) { await press(page, 'Hai la masă'); await look(`stalls-${i + 1}`); await press(page, 'Hai la masă'); }
  }
  await press(page, 'La hartă');
  await context.close();
});

// What's played by at a table: told at the start if it isn't the usual, on the
// slate and in the pause, and at the fair before sitting down.
job('the rules of the table', async () => {
  for (const [width, height, language] of [[320, 568, 'ro'], [568, 320, 'en'], [390, 844, 'en'], [1366, 650, 'ro']]) {
    const where = `${width}x${height} rules`;
    const { page, context, look } = await open(width, height, 1, { language, hints: false, from: 'patru', seen: [] });
    const [title, close, differs, map, stall, sit] = language === 'ro'
      ? ['Regulile mesei', 'Închide', 'Aici se joacă altfel', 'Harta', 'Târgul: masa 1 din 7', 'Hai la prima masă']
      : ['Rules at this table', 'Close', 'It’s played differently here', 'Map', 'The fair: table 1 of 7', 'To the first table'];
    const sheet = page.locator('#overlay .house-rules');
    await page.evaluate(() => {
      localStorage.setItem('ghinda.wins.v1', JSON.stringify({ florea: 3, vasile: 3, patru: 3, ileana: 4, hans: 3, aron: 3 }));
      localStorage.setItem('ghinda.wedding.v1', JSON.stringify({ at: 0, won: 0, guests: ['vasile', 'florea', 'patru', 'ileana', 'hans', 'aron', 'ileana'], took: [] }));
    });
    await page.reload();
    await press(page, 'No, dă!');
    await press(page, map);
    await press(page, stall);
    await page.locator('.stalls').waitFor();
    await look('rules-fair');
    await press(page, sit);
    await page.locator('.table').waitFor();
    await page.locator('#notch.show').getByText(differs).waitFor();
    await look('rules-told');
    await page.clock.runFor(7000);
    await wait(page);
    await page.locator('.slate').click();
    await page.clock.runFor(400);
    await sheet.waitFor();
    if (!await sheet.locator('.other').count()) problems.push(`${where}: nothing is marked as different`);
    await look('rules-sheet');
    await press(page, close);
    for (let i = 0; i < 5; i++) await page.locator('.slate').click();
    await page.clock.runFor(400);
    if (await sheet.count()) problems.push(`${where}: five taps on the slate opened the rules`);
    await page.locator('.play .icon').first().click();
    await look('rules-pause');
    await page.locator('#overlay').getByRole('button', { name: title }).click();
    await sheet.waitFor();
    await press(page, close);
    await page.locator('#overlay').getByRole('button', { name: title }).waitFor();
    await context.close();
  }
});

// Four stalls lost: the golden acorn is out of reach, so another fair is offered.
job('another fair', async () => {
  for (const [width, height] of [[320, 568], [568, 320], [1366, 650]]) {
    const { page, context, look } = await open(width, height, 1, { hints: false, from: 'patru' });
    const set = (took) => page.evaluate((took) => {
      localStorage.setItem('ghinda.wins.v1', JSON.stringify({ florea: 3, vasile: 3, patru: 3, ileana: 4, hans: 3, aron: 3 }));
      localStorage.setItem('ghinda.wedding.v1', JSON.stringify({ at: took.length, won: took.filter(Boolean).length, guests: ['florea', 'vasile', 'patru', 'ileana', 'hans', 'aron', 'ileana'], took }));
    }, took);
    const offered = () => page.getByRole('button', { name: 'Încă un târg', exact: true }).count();
    const visit = async (table) => { await page.reload(); await press(page, 'No, dă!'); await press(page, 'Harta'); await press(page, `Târgul: masa ${table} din 7`); await page.locator('.stalls').waitFor(); };
    await set([true, false, false, false]);
    await visit(5);
    if (await offered()) problems.push('another fair is offered while four can still be won');
    await set([true, false, false, false, false]);
    await visit(6);
    await look('fair-beyond');
    await press(page, 'Încă un târg');
    await look('fair-anew');
    if (await offered() || await page.locator('.stalls .won, .stalls .lost').count()) problems.push('the new fair is not new');
    if (!await page.getByText('Cel mai bun târg: 1 din 7').count()) problems.push('what was won at the old fair is forgotten');
    await context.close();
  }
});

// The longest a round of Popa can come to, which the deals above seldom bring.
job('popa, the longest result', async () => {
  for (const [language, longest] of [['ro', 'badea Vasile a rămas la urmă și ia o literă. badea Vasile îl avea pe Popa: încă una.'], ['en', 'badea Vasile was last and gets a letter. badea Vasile was holding Popa: one more.']]) {
    for (const [width, height] of [[320, 568], [568, 320], [744, 1133], [1366, 650]]) {
      const { page, context } = await open(width, height, 1, { language, hints: false, from: 'hans', ritual: false, games: { popa: { pace: 'tihnit' } } });
      await press(page, 'No, dă!');
      await page.locator('.stool .sit').click();
      await page.locator('#app .foot .red').click();
      const over = page.locator('.of-popa:has(.backs.open) .panel:not([hidden]) .red:not(.big)');
      for (let i = 0; i < 500 && !await over.count(); i++) {
        await page.evaluate(() => (document.querySelector('.panel:not([hidden]) .btn.red') ?? document.querySelector('.hand .card:not(:disabled)'))?.click());
        await page.clock.runFor(200);
      }
      if (!await over.count()) problems.push(`${width}x${height} the round of Popa never ends`);
      else {
        const under = await page.evaluate((text) => {
          const panel = document.querySelector('.panel');
          panel.querySelector('p').textContent = text;
          const a = panel.getBoundingClientRect();
          return [...document.querySelectorAll('.backs.open .card')].filter((card) => { const b = card.getBoundingClientRect(); return b.left < a.right - 1 && b.right > a.left + 1 && b.top < a.bottom - 1 && b.bottom > a.top + 1; }).length;
        }, longest);
        if (under) problems.push(`${width}x${height} ${language}: ${under} open cards under the result`);
      }
      await context.close();
    }
  }
});

// The game of the day, begun from a link, finished and sent. Then again from the drawer.
job('the game of the day', async () => {
  const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'hans' });
  await page.goto(`${ADDRESS}?zi=2026-12-20`);
  await page.locator('.screen').waitFor();
  if (!await page.getByRole('dialog', { name: 'Partida din 20 decembrie' }).count()) problems.push('a link does not open its day');
  if (page.url().includes('zi=')) problems.push('the day stays in the address');
  await press(page, 'Închide');
  await press(page, 'Partida zilei');
  await page.locator('#overlay .sheet .foot .red').click();
  await playOn(page, 'end');
  await look('daily-end');
  await press(page, 'La ladă');
  await page.goBack();
  await press(page, 'Partida zilei: jucată');
  await look('daily-done');
  if (!await page.getByRole('button', { name: 'Trimite' }).count()) problems.push('nothing to send');
  await press(page, 'Închide');
  // Whatever can be touched in the room, and the last trick at the table.
  await press(page, 'No, dă!');
  const poke = (what, times = 1) => page.evaluate(([sel, n]) => { for (let i = 0; i < n; i++) document.querySelector(sel).click(); }, [what, times]);
  for (let i = 0; i < 6; i++) { await poke('.stands.sticla'); await poke('.stands.pahar'); }
  await catHome(page);
  await poke('.stands.pisica', 5);
  for (const i of [1, 0, 1, 1, 0]) await page.evaluate((n) => document.querySelectorAll('.dish')[n].click(), i);
  if (!await page.locator('.melc').count()) problems.push('five plates do not call the snail');
  await poke('.stands.cana', 4);
  await poke('.lamp');
  await look('room-dark');
  await poke('.lamp');
  const cut = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ghinda.raboj.v1')).done));
  if (await page.evaluate(() => JSON.parse(localStorage.getItem('ghinda.settings.v1')).light) !== 'zi') problems.push('the lamp does not come back on');
  for (const id of ['sticla', 'pisica', 'cana', 'lampa', 'zi']) if (!cut.includes(id)) problems.push(`no notch for ${id}`);
  await begin(page, 'Cruce', null, ['patru, pe echipe']);
  await playOn(page, 'card');
  // Somebody may take everything at once, so the round can be over early.
  for (let i = 0; i < 40; i++) {
    if (await page.locator('#overlay .sheet.round').count()) { await page.locator('#overlay .sheet.round .foot .red').click(); await playOn(page, 'card'); }
    if (await page.locator('.taken:visible').count()) break;
    await page.locator('.held.can').first().click({ position: { x: 14, y: 40 }, force: true });
    await page.clock.runFor(60);
    await wait(page);
  }
  for (let i = 0; i < 6; i++) await poke('.props .snack');
  await page.locator('.taken').click();
  await look('last-trick');
  await press(page, 'Închide');
  await context.close();
});

// The pack by itself: laid out, shuffled, one card held close, and its story.
for (const [w, hh, touch] of [[320, 568, 1], [568, 320, 1], [744, 1133, 1], [1366, 650, 0]]) {
  job(`the pack ${w}x${hh}`, async () => {
    const { page, context, look } = await open(w, hh, touch, { from: 'hans' });
    await press(page, 'Despre');
    await press(page, 'Pachetul');
    await look('pack');
    const order = () => page.locator('.laid-out').first().locator('li').evaluateAll((all) => all.map((el) => el.dataset.card).join());
    const before = await order();
    await press(page, 'Amestecă');
    await page.clock.runFor(1500);
    const mixed = await order();
    if (mixed === before || mixed.split(',').sort().join() !== before.split(',').sort().join()) problems.push('the pack is not shuffled');
    await press(page, 'Taie');
    await page.clock.runFor(1500);
    await press(page, 'Cu fața în jos');
    await look('pack-down');
    if (await page.locator('.laid-out').first().locator('.back').count() !== 33) problems.push('the cards are not face down');
    await press(page, 'Rânduiește');
    await page.clock.runFor(1500);
    if (await order() !== before) problems.push('the pack is not put in order');
    await press(page, 'Treiar de ghindă');
    await look('pack-one');
    if (!await page.getByText('Wilhelm Tell', { exact: true }).count()) problems.push('nobody says who is on the card');
    await press(page, 'Întoarce');
    if (!await page.locator('.both.turned').count()) problems.push('the card does not turn over');
    await press(page, 'Mai aproape');
    if (!await page.locator('.stage.near').evaluate((el) => el.scrollWidth > el.clientWidth * 2)) problems.push('the card does not come closer');
    await press(page, 'Cartea următoare');
    if (!await page.getByText('Rudolf Harras', { exact: true }).count()) problems.push('the next card does not come');
    // Asked for faster than it moves, and pulled aside: one card is left, in its place.
    const held = async (what) => {
      await page.clock.runFor(700);
      await page.waitForFunction(() => document.querySelectorAll('.slide').length === 1, null, { timeout: 3000 }).catch(() => problems.push(`${what}: more than one card is left`));
      if (await page.locator('.slide').evaluate((el) => el.style.transform || el.style.opacity)) problems.push(`${what}: the card is left aside`);
      return page.locator('#overlay h2').textContent();
    };
    const pulled = async (by) => {
      const { x, y, width, height } = await page.locator('.stage').boundingBox();
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
      await page.mouse.move(x + width / 2 + by, y + height / 2, { steps: 5 });
      await page.clock.runFor(400);
      await page.waitForTimeout(300);
      await page.mouse.up();
    };
    const first = await held('next');
    await page.locator('.viewer .step').last().evaluate((el) => { for (let i = 0; i < 4; i++) el.click(); });
    const fifth = await held('four at once');
    await pulled(-40);
    if (await held('pulled a little') !== fifth) problems.push('a card pulled only a little is gone');
    await pulled(90);
    if (await held('pulled back') === fifth) problems.push('a pulled card does not give way');
    await page.locator('.viewer .step').first().evaluate((el) => { for (let i = 0; i < 3; i++) el.click(); });
    if (await held('back') !== first) problems.push('the cards do not come back in the same order');
    await page.goBack();
    // A back has nothing told about it, so it stands in the middle.
    await page.locator('[data-card^="verso-"] .card').first().click();
    await look('pack-back');
    const aside = await page.locator('#overlay .sheet.one').evaluate((el) => { const [a, b] = [el, el.querySelector('.viewer')].map((one) => one.getBoundingClientRect()); return Math.abs(a.left + a.width / 2 - b.left - b.width / 2); });
    if (aside > 12) problems.push(`${w}x${hh} the back of a card stands ${Math.round(aside)} px aside`);
    await page.goBack();
    await press(page, 'Povestea');
    await look('pack-story');
    await page.goBack();
    if (!await page.getByRole('dialog', { name: 'Despre' }).count()) problems.push('Back from the pack does not go where it was opened');
    await context.close();
  });
}

// Touched twice in a hurry, a button moves once and nothing breaks.
job('touched twice', async () => {
  const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'hans' });
  await press(page, 'No, dă!');
  await begin(page, 'Șeptic american', null, ['doi']);
  let twice = 0;
  for (let i = 0; i < 60 && twice < 3; i++) {
    const now = await wait(page);
    if (now === 'broken') { problems.push('a second touch breaks the game'); break; }
    const draw = page.locator('.actions button').filter({ hasText: 'Trag una' });
    if (await draw.count()) { twice++; await draw.first().evaluate((el) => { el.click(); el.click(); }); await look(`twice-${twice}`); }
    else if (now === 'bid') await page.locator('.panel .btn:enabled').first().click();
    else if (now === 'card') await page.locator('.held.can').first().click({ position: { x: 14, y: 40 }, force: true });
    else await page.locator('#overlay .sheet .foot button').last().click();
    await page.clock.runFor(100);
  }
  if (!twice) problems.push('nothing was touched twice');
  await context.close();
});

// Out of cards while the others go on: the rest can be watched, or skipped.
job('until one is left', async () => {
  const American = await import('../js/games/american.js');
  const { DECK_32 } = await import('../js/deck.js');
  for (const [w, h] of [[320, 568], [844, 390], [1366, 768]]) {
    const { page, context, look } = await open(w, h, 1, { hints: false, from: 'hans', last: 'american' });
    const deck = DECK_32.filter((card) => card !== 'verde-8' && card !== 'verde-9');
    const hands = [['verde-8'], deck.splice(0, 9), [], deck.splice(0, 3)];
    const state = { ...American.create({ players: 4, toTheEnd: true }, 5), cut: 0, n: 9, hands, stock: deck, pile: [{ seat: 3, card: 'verde-9' }], suit: 'verde', turn: 0, out: [2], pot: 9 };
    await page.evaluate((saved) => localStorage.setItem('ghinda.game.american.v1', JSON.stringify(saved)), { people: [null, 'ileana', 'hans', 'vasile'], level: 'mediu', state });
    await page.reload();
    await page.locator('.goes-on').click();
    await wait(page);
    if (w < 1200 && await page.locator('.left .backs').getAttribute('data-count') !== '9') problems.push(`${w}x${h} it does not say how many cards there are`);
    await page.locator('.held.can').first().click({ position: { x: 14, y: 40 }, force: true });
    await page.clock.runFor(700);
    await look('watching');
    await press(page, 'Vezi rezultatul');
    await page.clock.runFor(400);
    await look('until-one');
    if (!await page.locator('.panel').getByText('Tu ai ieșit pe locul 2 și iei 2 boabe.').count()) problems.push(`${w}x${h} the round is not finished at once`);
    await context.close();
  }
});

// The same games with French-suited cards, chosen from the settings and back.
job('the french pack', async () => {
  const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'hans' });
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`the french pack has no ${r.url()}`); });
  const alts = () => page.locator('.held img[alt]').evaluateAll((all) => all.map((el) => el.alt).filter(Boolean).join());
  await press(page, 'No, dă!');
  await begin(page, 'Cruce', null, ['doi']);
  await playOn(page, 'card');
  await page.goBack();
  await press(page, 'Setări');
  await press(page, 'Înfățișare');
  await press(page, 'Franțuzești');
  await look('french-settings');
  await press(page, 'Închide');
  await page.goBack();
  if (await page.locator(".held img[src*='images/cards/']").count()) problems.push('the cards in the hand stay as they were');
  await playOn(page, 'round');
  await look('french-round');
  await page.goBack();
  await press(page, 'La ladă');
  for (const name of ['Șeptic american', 'Minți!', 'Șaizeci și șase']) {
    await begin(page, name);
    let said = '';
    await playOn(page, name === 'Minți!' ? 'end' : 'round', async (what) => { await look(`french-${name.slice(0, 6)}-${what}`); said += await alts() + await page.locator('body').innerText(); });
    if (/treiar|doiar|pătrar|ghindă|dubă/i.test(said)) problems.push(`${name}: words of the other pack`);
    if (name !== 'Minți!') await page.goBack();
    await press(page, 'La ladă');
  }
  await begin(page, 'Popa');
  await playOn(page, 'card');
  if (/Popă de/.test(await alts())) problems.push('a king is called popă at Popa prostu\'');
  await context.close();
});

// What Hans says once a game is over, and what's behind it.
for (const [w, hh, touch] of [[320, 568, 1], [568, 320, 1], [1366, 650, 0]]) {
  job(`hans at the end ${w}x${hh}`, async () => {
    for (const [name, id, options, more] of [['Șeptic', 'septic', ['1'], 'Rundă cu rundă'], ['Douăzeci și unu', 'douazecisiunu', [], 'Tură cu tură'], ['Minți!', 'minti', [], 'Minciună cu minciună']]) {
      const { page, context, look } = await open(w, hh, touch, { speed: 'iute', hints: false, from: 'hans', partner: 'hans' });
      await press(page, 'No, dă!');
      await begin(page, name, null, options);
      await playOn(page, 'end');
      const says = page.locator('.hans-says .quote');
      for (let i = 0; i < 60 && !await says.filter({ hasNotText: 'mai socotește' }).count(); i++) { await page.clock.runFor(100); await new Promise((done) => { setTimeout(done, 60); }); }
      if (!await says.filter({ hasNotText: 'mai socotește' }).count()) { problems.push(`Hans says nothing at the end of ${id}`); await context.close(); continue; }
      await says.scrollIntoViewIfNeeded();
      await look(`hans-${id}`);
      // He's the guest here, so he says first what he was in the game.
      if (!/^Hans(Am |Acum |M-ai |Bine |Nici eu )/.test((await says.innerText()).replace(/\s*\n\s*/, ''))) problems.push(`Hans says nothing of having played ${id}: ${await says.innerText()}`);
      const button = page.getByRole('button', { name: more, exact: true });
      if (await button.count()) {
        await button.click();
        await look(`hans-${id}-more`);
        await page.goBack();
        if (await page.locator('#overlay .sheet').count() || !await page.locator('.screen.end').count()) problems.push(`Back from what Hans saw at ${id} does not go to the end`);
      }
      await context.close();
    }
    const { page, context, look } = await open(w, hh, touch, { from: 'hans' });
    await page.evaluate(() => localStorage.setItem('ghinda.joc.v1', JSON.stringify({ bids: [0, 0, 0, 0], mates: {}, slips: { greu: 3 }, seen: 5, clean: 2, last: 'x', weeks: {}, more: { septic: { slips: { lasa: 4 }, seen: 6, clean: 2, last: 'y' }, saizecisase: { slips: {}, seen: 1, clean: 1, last: 'z' } } })));
    await page.reload();
    await press(page, 'No, dă!');
    await press(page, 'Recorduri');
    await press(page, 'Cum joci tu');
    await page.locator('.at-game').last().scrollIntoViewIfNeeded();
    await look('hans-habits');
    if (await page.locator('.at-game').count() !== 3) problems.push('Hans does not tell the games apart');
    await context.close();
  });
}

// Thrown cards, whoever looks on, the rules of a host and the evening of the week.
job('the evening', async () => {
  const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'patru', throws: true, hosts: true, partner: 'florea' });
  await page.evaluate(() => { localStorage.setItem('ghinda.wins.v1', JSON.stringify({ florea: 3, vasile: 3, patru: 3, ileana: 3, hans: 3, aron: 3 })); localStorage.setItem('ghinda.best.v1', JSON.stringify({ wedding: 2 })); });
  await page.reload();
  await press(page, 'No, dă!');
  await page.locator('.drawer .plate').getByText('Cruce', { exact: true }).click();
  await page.locator('.at-host').scrollIntoViewIfNeeded();
  await look('at-host');
  if (await page.locator('.setup details').count()) problems.push('the rules can be changed at a host');
  await page.locator('#app .foot .red').click();
  await playOn(page, 'card');
  if (await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('ghinda.game.v1')).state.options).join()) !== '4,11,3,6,true,lead,false,false,false,false') problems.push('not the rules of the host');
  await press(page, 'Ce-ai da tu?');
  await look('advice');
  if (!await page.locator('.held.advised').count() && !await page.locator('.panel:not([hidden])').count()) problems.push('no card is shown by whoever looks on');
  const drag = async (up) => {
    const card = page.locator('.held.can').first();
    const box = await card.boundingBox();
    const [x, y] = [box.x + 14, box.y + 40];
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 5; i++) await page.mouse.move(x, y - (up / 5) * i);
    const name = await card.getAttribute('data-card');
    await page.mouse.up();
    return page.locator(`.held[data-card="${name}"]`).count();
  };
  if (!await drag(30)) problems.push('a card dragged a little was given');
  if (await drag(260)) problems.push('a card thrown was not given');
  await look('thrown');
  await playOn(page, 'round');
  await press(page, 'Cum a fost runda');
  for (let i = 0; i < 60 && !await page.locator('.review .quote').filter({ hasNotText: 'se uită' }).count(); i++) { await page.clock.runFor(100); await new Promise((done) => { setTimeout(done, 60); }); }
  await look('hans');
  // The slate can be gone along, and says how things stood.
  const told = () => page.locator('.review .told').textContent();
  const atEnd = await told();
  await page.locator('.review .plot input').press('ArrowLeft');
  if (await told() === atEnd || !/^Mâna \d+: Noi \d+, Ei \d+$/.test(await told())) problems.push(`the slate says ${await told()}`);
  if (await page.locator('.review .quote').filter({ hasText: 'se uită' }).count()) problems.push('Hans never says anything');
  await press(page, 'Închide');
  await page.goBack();
  await press(page, 'La ladă');
  await page.goBack();
  await press(page, 'Partida zilei');
  await press(page, 'Șezătoarea');
  await look('evening');
  await press(page, 'Hai la șezătoare!');
  for (let i = 0; i < 3; i++) {
    await playOn(page, 'end');
    await look(`evening-${i + 1}`);
    if (i < 2) await press(page, 'Mai departe');
  }
  if (!await page.evaluate(() => JSON.parse(localStorage.getItem('ghinda.sezatoare.v1')).first)) problems.push('the evening is not kept');
  await press(page, 'Încă o dată');
  await look('evening-again');
  await context.close();
});

// A card taken back on the easiest level, a lost round tried once more, and a
// game sent to somebody else.
job('once more', async () => {
  const { page, context, look } = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'florea', level: 'usor', ritual: false, letters: 'foarte', games: { cruce: { target: 21 } } });
  await press(page, 'No, dă!');
  await begin(page, 'Cruce', null, ['patru, pe echipe']);
  await playOn(page, 'card');
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('ghinda.game.v1')).state.hands[0].join());
  await look('before');
  const before = await kept();
  await page.locator('.held.can').first().click({ position: { x: 14, y: 40 }, force: true });
  await look('take-back');
  await press(page, 'O iau înapoi');
  if (await kept() !== before) problems.push('the card did not come back');
  if (await page.locator('.take-back:visible').count()) problems.push('a card may be taken back twice');
  const again = page.getByRole('button', { name: 'Încă o dată, cu aceleași cărți' });
  for (let i = 0; i < 12 && !await again.count(); i++) {
    await playOn(page, 'round');
    if (!await again.count()) await page.locator('#overlay .sheet .foot .red').click();
  }
  await look('lost');
  const saved = await page.evaluate(() => localStorage.getItem('ghinda.game.v1'));
  await again.click();
  await playOn(page, 'round');
  await look('tried');
  if (await page.evaluate(() => localStorage.getItem('ghinda.game.v1')) !== saved) problems.push('trying a round again changed the game');
  await press(page, 'Înapoi la partidă');
  await playOn(page, 'round');
  await page.goBack();
  await look('pause-send');
  await context.close();
  const other = await open(390, 844, 1, { speed: 'iute', hints: false, from: 'hans' });
  await other.page.goto(`${ADDRESS}?joc=cruce.0.zik0z.045.0100000000.4_`);
  await other.page.locator('.screen').waitFor();
  await other.look('sent');
  await other.page.locator('#overlay .sheet .foot .red').click();
  await playOn(other.page, 'end');
  await other.look('sent-end');
  if (await other.page.evaluate(() => localStorage.getItem('ghinda.records.v1'))) problems.push('a game that was sent counts');
  await other.context.close();
});

// The name beside the acorn in both kinds of letters, and what's on the chest
// at even distances.
for (const [w, h] of [[320, 568], [390, 844], [744, 1133], [844, 390], [1440, 800], [2560, 1440]]) {
  job(`${w}x${h} the chest`, async () => {
    const { page, context } = await open(w, h, 1, { hints: false, from: 'florea' });
    for (const old of [true, false]) {
      const beside = await page.evaluate((on) => {
        document.querySelector('.title').closest('.old, :root').classList.toggle('old', on);
        document.documentElement.classList.toggle('old', on);
        const h1 = document.querySelector('.title h1');
        return h1.scrollWidth <= h1.clientWidth && h1.clientHeight < h1.querySelector('img').clientHeight * 1.5;
      }, old);
      if (!beside) problems.push(`${w}x${h} the name is not beside the acorn (${old ? 'old' : 'new'} letters)`);
    }
    await press(page, 'No, dă!');
    await catHome(page);
    const gaps = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.on-lid > *')].map((el) => el.getBoundingClientRect()).filter((b) => b.width);
      return boxes.slice(1).map((b, i) => b.left - boxes[i].right);
    });
    if (h > 480) {
      // The cat turned round keeps its shape, and the jug is emptied, then lifted.
      for (let i = 0; i < 5; i++) await page.locator('.stands.pisica').click();
      const shape = async () => { const box = await page.locator('.stands.pisica img').boundingBox(); return box.width / box.height; };
      for (let i = 0; i < 40 && Math.abs(await shape() - 238 / 380) > .02; i++) await new Promise((done) => { setTimeout(done, 50); });
      if (Math.abs(await shape() - 238 / 380) > .02) problems.push(`${w}x${h} the cat is out of shape: ${await shape()}`);
      for (let i = 0; i < 4; i++) { await page.locator('.stands.cana').click(); await page.clock.runFor(1000); }
      if (!await page.locator('.stands.cana.lifted').count()) problems.push(`${w}x${h} the jug is not lifted`);
    }
    if (h > 480 && (gaps.length !== 4 || Math.min(...gaps) < 4 || Math.max(...gaps) - Math.min(...gaps) > 2)) problems.push(`${w}x${h} the things on the chest are not evenly set: ${gaps}`);
    if (await page.locator('.stands.cutie').isVisible()) {
      await page.locator('.stands.cutie').click();
      await page.clock.runFor(600); // its lid goes up first
      if (!await page.getByRole('dialog', { name: 'Pachetul' }).count()) problems.push(`${w}x${h} the box on the chest does not open the pack`);
      // Its button with two names keeps its picture where it is.
      const at = async () => (await page.locator('.pack-does .btn:nth-child(4) img').boundingBox()).x;
      const before = await at();
      await page.locator('.pack-does .btn:nth-child(4)').click();
      if (Math.abs(await at() - before) > .5) problems.push(`${w}x${h} the button that turns the pack moves its picture`);
    } else if (h > 480) problems.push(`${w}x${h} the box is not on the chest`);
    await context.close();
  });
}

// A dialog opened from another one lies over it, and the lower one is still the
// same when somebody comes back, read as far as it was.
// The slate of the dev mode: it opens, goes up out of the way, scrolls, and lets
// the screen rest when nothing happens.
job('the dev slate', async () => {
  for (const [width, height] of [[320, 568], [844, 390]]) {
    const { page, context } = await open(width, height, 1, { hints: false, from: 'florea' });
    const where = `${width}x${height} dev`;
    await press(page, 'Despre');
    const version = page.locator('#overlay').getByText(/^\D*\d+\.\d+\.\d+/).last();
    for (let i = 0; i < 7; i++) await version.click();
    const slate = page.locator('#dev');
    await slate.waitFor();
    await press(page, 'Închide');
    await press(page, 'No, dă!');
    await page.locator('.screen.chest').waitFor();
    await page.clock.runFor(1000);
    await page.clock.runFor(9000);
    if (await slate.locator('button').textContent() !== 'repaus') problems.push(`${where}: frames are counted while nothing moves`);
    await slate.locator('button').click();
    await page.clock.runFor(600);
    if (!/pierdute \d/.test(await slate.locator('pre').textContent())) problems.push(`${where}: nothing on the slate`);
    // At once, before the log is written over it.
    if (!await slate.locator('pre').evaluate((el) => { el.textContent = 'x\n'.repeat(60); return el.scrollHeight > el.clientHeight + 100; })) problems.push(`${where}: the slate doesn't scroll`);
    await page.clock.runFor(1200); // the log is back, and as high as it was
    const up = () => slate.evaluate((el) => parseFloat(el.style.getPropertyValue('--up')));
    const before = await slate.locator('button').boundingBox();
    await page.mouse.move(before.x + 20, before.y + 12);
    await page.mouse.down();
    await page.mouse.move(before.x + 20, before.y - 60, { steps: 4 });
    await page.mouse.up();
    if (Math.abs(await up() - 72) > 3) problems.push(`${where}: pulled up by 72, it went ${await up()}`);
    if (!await page.locator('#dev.open').count()) problems.push(`${where}: pulling it closed it`);
    await context.close();
  }
});

// People in their own language: what they say fits, with what it means, and the
// invitation after the first game turns it on.
job('their own language', async () => {
  for (const [width, height] of [[320, 568], [568, 320], [390, 844], [1366, 650]]) for (const language of ['ro', 'en']) {
    const name = `${width}x${height} ${language} tongue`;
    const { page, context } = await open(width, height, 1, { language, hints: false, from: 'hans', partner: 'aron', chatter: 'slobod', tongue: 'toata' });
    await press(page, 'No, dă!');
    await page.locator('.drawer').first().click();
    await page.locator('.foot .red').click();
    await page.locator('.table').waitFor();
    await page.locator('.bubble .means').first().waitFor({ timeout: 30000 }).catch(() => problems.push(`${name}: nobody says anything`));
    await page.clock.runFor(700);
    await page.waitForTimeout(400);
    const out = await page.evaluate(() => {
      const bubble = document.querySelector('.bubble:not([hidden])');
      if (!bubble) return [];
      const longest = [['Tudjátok, ma szerencsém volt. Szép idő van, nem?', 'Știți, am avut noroc azi. Vreme bună, nu? Chiar da']];
      return longest.filter(([text, means]) => {
        bubble.querySelector('span').textContent = text;
        bubble.querySelector('.means').textContent = means;
        const { left, right, top, bottom } = bubble.getBoundingClientRect();
        return left < 0 || top < 0 || right > innerWidth || bottom > innerHeight || bubble.scrollWidth > bubble.clientWidth + 1;
      });
    });
    if (out.length) problems.push(`${name}: the longest line does not fit`);
    if (process.env.SHOTS) await page.screenshot({ path: new URL(`./out/${name.replaceAll(' ', '-')}.png`, import.meta.url).pathname });
    await context.close();
  }
});

// The same without its meaning, until it's asked for: at the table and at the end.
job('no interpreter', async () => {
  for (const language of ['ro', 'en']) {
    const { page, context, look } = await open(360, 740, 1, { language, speed: 'iute', hints: false, from: 'florea', partner: 'hans', chatter: 'slobod', tongue: 'singur' });
    const alone = () => page.evaluate(() => Object.values(localStorage).filter((one) => /"alone":true/.test(one)).length);
    await press(page, 'No, dă!');
    await begin(page, 'Șeptic', null, ['1']);
    const said = page.locator('.bubble.sealed:not([hidden])');
    for (let i = 0; i < 60 && !await said.count(); i++) { await page.clock.runFor(200); await page.waitForTimeout(20); }
    if (!await said.count()) { problems.push(`${language}: nobody says anything in their own language`); await context.close(); continue; }
    if (await said.locator('.means').count()) problems.push(`${language}: it is told before it is asked for`);
    if (await said.first().evaluate((el) => getComputedStyle(el).backgroundColor) === 'rgba(0, 0, 0, 0)') problems.push(`${language}: the bubble has no paper`);
    await said.first().click();
    if (!await page.locator('.bubble.sealed .means').count()) problems.push(`${language}: a tap does not tell what it means`);
    if (await alone()) problems.push(`${language}: still counted as understood after a tap`);
    await look(`sealed-${language}`);
    await playOn(page, 'end');
    const line = page.locator('button.sealed').first();
    await look(`sealed-end-${language}`);
    await line.click();
    if (!await page.locator('.said .means').count()) problems.push(`${language}: at the end a tap does not tell what it means`);
    await context.close();
  }
});

job('how the cards are liked, on the first visit', async () => {
  for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [844, 390, 1], [1366, 650, 0]]) for (const [language, french, large, other] of [['ro', 'Franțuzești', 'Mari', 'De altundeva'], ['en', 'French', 'Large', 'Somewhere else']]) {
    const { page, context, look } = await open(width, height, touch, { language });
    const where = `${language} ${width}x${height}`;
    await press(page, 'No, dă!');
    await press(page, other);
    await look(`looks-${language}`);
    // Passed by, everything stays as it was, and nobody asks later.
    const saved = () => page.evaluate(() => { const { pack, signs, seen } = JSON.parse(localStorage.getItem('ghinda.settings.v1')); return JSON.stringify([pack, signs, seen]); });
    await press(page, 'No, dă!');
    await page.locator('.screen.chest').waitFor();
    if (await saved() !== '["ardelenesti",null,["signs"]]') problems.push(`${where}: passed by, there is ${await saved()}`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    if (language === 'en') { await page.evaluate(() => localStorage.setItem('ghinda.settings.v1', JSON.stringify({ v: 3, language: 'en' }))); await page.reload(); }
    await press(page, 'No, dă!');
    await press(page, other);
    await page.locator('.screen.looks').getByRole('button', { name: new RegExp(`^${french}`) }).click();
    await page.locator('.screen.looks').getByRole('button', { name: large, exact: true }).click();
    await look(`looks-chosen-${language}`);
    const faces = await page.evaluate(() => [...document.querySelectorAll('.looks .card')].map((card) => [card.querySelector('img').getAttribute('src'), getComputedStyle(card.querySelector('.sign')).display].join()));
    if (faces.join(' ') !== 'images/franceze/rosu-2.webp,none images/franceze/rosu-2.webp,flex') problems.push(`${where}: shown are ${faces}`);
    await press(page, 'No, dă!');
    if (await saved() !== '["franceze",true,["signs"]]') problems.push(`${where}: chosen, there is ${await saved()}`);
    await context.close();
  }
});

job('what is felt', async () => {
  for (const [touch, reduced] of [[1, 'no-preference'], [1, 'reduce'], [0, 'no-preference']]) {
    const { page, context, look } = await open(390, 844, touch, { from: 'hans', muted: true });
    const where = `touch ${touch}, motion ${reduced}`;
    await page.emulateMedia({ reducedMotion: reduced });
    await page.evaluate(() => { window.felt = []; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (what) => { window.felt.push(what.join()); return true; } }); });
    const feltNow = async () => { await page.evaluate(async () => { const { playSound } = await import('./js/audio.js'); playSound('slam'); playSound('card'); }); await page.clock.runFor(50); return page.evaluate(() => window.felt.splice(0).join(' ')); };
    await press(page, 'Setări');
    await press(page, 'Sunet și vorbă');
    const toggle = page.getByRole('switch', { name: 'Vibrații' });
    if (await toggle.count() !== touch) problems.push(`${where}: the setting is there ${await toggle.count()} times`);
    const before = await feltNow();
    if (before !== (touch && reduced !== 'reduce' ? '12' : '')) problems.push(`${where}: at first "${before}" is felt`);
    if (touch) {
      await toggle.click();
      await page.clock.runFor(50);
      const [atOnce, after] = [await page.evaluate(() => window.felt.splice(0).join(' ')), await feltNow()];
      if (`${atOnce}|${after}` !== (reduced === 'reduce' ? '28|12' : '|')) problems.push(`${where}: switched, "${atOnce}|${after}" is felt`);
      await toggle.scrollIntoViewIfNeeded();
      await look(`felt-${reduced}`);
    }
    await context.close();
  }
});

job('starting all over', async () => {
  for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [1366, 650, 0]]) for (const [language, records, start, close, all] of [['ro', 'Recorduri', 'Ia-o de la început', 'Închide', 'Șterge tot'], ['en', 'Records', 'Start all over', 'Close', 'Delete everything']]) {
    const { page, context, look } = await open(width, height, touch, { language, from: 'hans', v: 3 });
    const where = `${language} ${width}x${height}`;
    await page.evaluate(() => { localStorage.setItem('ghinda.wins.v1', '{"hans":3}'); localStorage.setItem('other.app', 'stays'); });
    await page.reload();
    await press(page, 'No, dă!');
    await press(page, records);
    await press(page, start);
    await look(`wipe-${language}`);
    await press(page, close);
    if (!await page.evaluate(() => localStorage.getItem('ghinda.wins.v1'))) problems.push(`${where}: closing deletes`);
    await press(page, start);
    await press(page, all);
    await page.locator('.screen.cover').waitFor();
    const left = await page.evaluate(() => JSON.stringify([localStorage.getItem('ghinda.wins.v1'), localStorage.getItem('other.app'), JSON.parse(localStorage.getItem('ghinda.settings.v1')).language, JSON.parse(localStorage.getItem('ghinda.settings.v1')).from ?? null]));
    if (left !== `[null,"stays","${language}",null]`) problems.push(`${where}: what is left is ${left}`);
    await press(page, 'No, dă!');
    await page.locator('.screen.origin').waitFor();
    await context.close();
  }
});

job('the question about large signs', async () => {
  for (const [width, height, small] of [[390, 844, true], [844, 390, true], [1366, 768, false]]) {
    const { page, context, look } = await open(width, height, small, { speed: 'iute', hints: true, from: 'florea', rules: 'deloc', chatter: 'tace', seen: [] });
    await press(page, 'No, dă!');
    await begin(page, 'Cruce', null, []);
    const asked = page.locator('#notch.show').getByText('Se văd bine cărțile?');
    const onward = async () => { const ok = page.getByRole('button', { name: 'Am înțeles', exact: true }); if (await ok.isVisible()) await ok.click(); else if (await page.getByRole('button', { name: 'Bat', exact: true }).isVisible()) await press(page, 'Bat'); await page.clock.runFor(200); await page.waitForTimeout(20); };
    for (let i = 0; i < 60 && !await asked.count(); i++) await onward();
    if (!!await asked.count() !== small) problems.push(`${width}x${height}: ${small ? 'nobody asks' : 'asked'} about large signs`);
    if (await page.locator('.table.signs').count()) problems.push(`${width}x${height}: large signs without being asked for`);
    if (small) {
      await look('signs-asked');
      // Something else may be explained just then: the question comes back after it.
      const yes = () => page.evaluate(() => { const el = document.querySelector('#notch.show button'); el?.click(); return !!el; });
      for (let i = 0; i < 60 && !await yes(); i++) await onward();
      await page.locator('.table.signs').waitFor().catch(() => problems.push(`${width}x${height}: a yes changes nothing`));
    }
    await context.close();
  }
});

job('cards left as they came', async () => {
  for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [844, 390, 1], [1366, 650, 0]]) for (const [name, options] of [['Cruce', ['patru, pe echipe']], ['Cruce', ['trei']], ['Șeptic american', ['doi']]]) {
    const what = `${width}x${height} ${name} ${options}`;
    const { page, context, look } = await open(width, height, touch, { speed: 'iute', hints: false, from: 'florea', ritual: false, chatter: 'tace', sorts: false });
    await press(page, 'No, dă!');
    await begin(page, name, null, options);
    const held = () => page.evaluate(() => [...document.querySelectorAll('.hand .held')].map((c) => c.dataset.card).join());
    const dealt = () => page.evaluate(() => { for (const one of Object.values(localStorage)) try { const { state } = JSON.parse(one); if (state?.hands) return state.hands[0].join(); } catch { /* another */ } return null; });
    const tidy = page.locator('.tidy');
    for (let i = 0; i < 80 && !(await page.locator('.hand .held.can').count() || await page.locator('.panel:not([hidden]) .btn').count()); i++) { await page.clock.runFor(200); await page.waitForTimeout(10); }
    await page.clock.runFor(1500);
    if (await held() !== await dealt()) problems.push(`${what}: ${await held()} was dealt as ${await dealt()}`);
    await look(`loose-${name}${options}`);
    // One is dragged to the front.
    const box = await page.locator('.hand .held').nth(2).boundingBox();
    const first = await page.locator('.hand .held').first().boundingBox();
    const moved = (await held()).split(',')[2];
    await page.mouse.move(box.x + 12, box.y + 30);
    await page.mouse.down();
    await page.mouse.move(box.x - 10, box.y + 30, { steps: 3 });
    await page.mouse.move(first.x - 14, first.y + 30, { steps: 4 });
    await page.mouse.up();
    if ((await held()).split(',')[0] !== moved) problems.push(`${what}: ${moved} was not moved to the front: ${await held()}`);
    if (await tidy.isVisible()) {
      await tidy.click();
      await page.clock.runFor(900);
      if (await tidy.isVisible()) problems.push(`${what}: still not in order`);
      const suits = (await held()).split(',').map((card) => card.split('-')[0]);
      if (suits.filter((suit, i) => suit !== suits[i - 1]).length !== new Set(suits).size) problems.push(`${what}: not by suits: ${suits}`);
    } else problems.push(`${what}: nothing to put them in order with`);
    await context.close();
  }
});

job('the invitation to hear them', async () => {
  for (const language of ['ro', 'en']) {
    const { page, context, look } = await open(360, 740, 1, { language, speed: 'iute', hints: true, from: 'florea', partner: 'hans', chatter: 'slobod', throws: true, seen: [] });
    await press(page, 'No, dă!');
    await begin(page, 'Șeptic', null, ['1']);
    await playOn(page, 'end');
    const asked = page.locator('#notch.show').getByText(language === 'ro' ? 'Vrei să-l auzi' : 'Would you like to hear them');
    for (let i = 0; i < 40 && !await asked.count(); i++) await page.clock.runFor(500);
    if (!await asked.count()) { problems.push(`${language}: nobody asks`); await context.close(); continue; }
    if (await page.locator('.said [lang]').count()) problems.push(`${language}: in their own language before it was asked for`);
    await page.locator('#notch button').click();
    await page.locator('.said [lang]').first().waitFor();
    const how = () => page.evaluate(() => Object.values(localStorage).some((one) => /"tongue":"toata"/.test(one)));
    if (!await how()) problems.push(`${language}: a yes is not kept`);
    await page.clock.runFor(6000);
    await look(`invited-${language}`);
    await context.close();
  }
});

job('the middle', async () => {
  for (const [width, height] of [[600, 950], [1180, 820], [390, 844], [844, 390]]) {
    const { page, context } = await open(width, height, 1, { hints: false, from: 'florea' });
    await press(page, 'Despre');
    await page.locator('#overlay .links .btn', { hasText: 'De știut' }).click();
    await page.clock.runFor(600);
    const at = await page.evaluate(() => ['.write', '.scroll', '.foot .btn'].map((what) => { const { x, width } = document.querySelector(`#overlay ${what}`).getBoundingClientRect(); return { middle: x + width / 2, width }; }));
    if (Math.abs(at[0].middle - at[1].middle) > 1) problems.push(`${width}x${height}: the button is ${at[0].middle - at[1].middle} off the middle`);
    // The acorn beside the page: it goes with it, can be pulled, and stays on the paper.
    const acorn = page.locator('#overlay .rope i');
    const top = () => page.locator('#overlay .scroll').evaluate((el) => [el.scrollTop, el.scrollHeight - el.clientHeight]);
    const first = await acorn.boundingBox();
    const paper = await page.locator('#overlay .sheet').boundingBox();
    if (first.x + first.width > paper.x + paper.width - 2) problems.push(`${width}x${height}: the acorn hangs off the paper`);
    await page.locator('#overlay .scroll').evaluate((el) => { el.scrollTop = 9999; });
    await page.waitForTimeout(100);
    const low = await acorn.boundingBox();
    if (low.y - first.y < 60) problems.push(`${width}x${height}: the acorn doesn't go with the page`);
    await page.mouse.move(low.x + 9, low.y + 17);
    await page.mouse.down();
    await page.mouse.move(low.x + 9, (first.y + low.y) / 2 + 17, { steps: 4 });
    await page.mouse.up();
    const [now, all] = await top();
    if (Math.abs(now / all - 0.5) > 0.04) problems.push(`${width}x${height}: pulled halfway up, the page is at ${now} of ${all}`);
    // On its side the button to close is a small cross at the top.
    if (height < 480 && await page.locator('#overlay .foot .btn .sign-of:visible').count()) problems.push(`${width}x${height}: a sign is squeezed in beside the cross`);
    if (height > 480 && (Math.abs(at[0].middle - at[2].middle) > 1 || Math.abs(at[0].width - at[2].width) > 1)) problems.push(`${width}x${height}: the last two buttons aren't alike: ${JSON.stringify(at)}`);
    await context.close();
  }
});

job('dialogs over one another', async () => {
  const { page, context } = await open(390, 844, 1, { hints: false, from: 'florea' });
  const layers = () => page.evaluate(() => ['beneath', 'overlay', 'parting'].map((id) => document.querySelector(`#${id} h2`)?.textContent ?? '').join());
  const rest = async () => { await page.evaluate(settle); await page.waitForFunction(() => !document.querySelector('#parting').firstElementChild); };
  await press(page, 'Despre');
  await press(page, 'Pachetul');
  await rest();
  if (await layers() !== 'Despre,Pachetul,') problems.push(`the pack over About: ${await layers()}`);
  await page.evaluate(() => { document.querySelector('#overlay .sheet').dataset.same = '1'; });
  await page.locator('#overlay [data-card="duba-as"] button').click();
  await rest();
  if (await layers() !== 'Pachetul,As de dubă,') problems.push(`a card over the pack: ${await layers()}`);
  const at = await page.evaluate(() => document.querySelector('#beneath .scroll').scrollTop); // as far as the card
  if (await page.getByRole('button', { name: 'Amestecă', exact: true }).count()) problems.push('the dialog beneath can be reached');
  await press(page, 'Înapoi la pachet');
  await rest();
  await page.clock.runFor(100); // the flying card goes two frames after it lands
  const back = await page.evaluate(() => ({ same: document.querySelector('#overlay .sheet').dataset.same, top: document.querySelector('#overlay .scroll').scrollTop, left: document.querySelectorAll('.flying-card, .taken-out').length }));
  if (!back.same || Math.abs(back.top - at) > 2 || back.left) problems.push(`the pack was made anew or moved: ${JSON.stringify(back)}, ${at}`);
  // The card's buttons keep a layer of their own, and the shade doesn't lie over the pack on the way back.
  await page.locator('#overlay [data-card="duba-as"] button').click();
  if (await page.locator('.stage').evaluate((el) => getComputedStyle(el).visibility) !== 'visible') problems.push('the card is not drawn until it lands');
  await rest();
  await page.evaluate(() => { [...document.querySelectorAll('#overlay .red')].at(-1).click(); });
  const shade = await page.evaluate(() => ['overlay', 'parting'].map((id) => getComputedStyle(document.querySelector(`#${id} .backdrop`), '::before').opacity).join());
  if (shade !== '1,0') problems.push(`the shade over the pack on the way back: ${shade}`);
  await rest();
  await page.clock.runFor(100);
  await page.goBack();
  await rest();
  if (await layers() !== ',Despre,') problems.push(`back in About: ${await layers()}`);
  // While the phone's bars are over the game, all of it is one layer.
  const kept = () => page.evaluate(() => getComputedStyle(document.querySelector('#overlay .frame')).willChange);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  if (await kept() !== 'auto') problems.push(`layers are kept with the bars over the game: ${await kept()}`);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.clock.runFor(900);
  if (await kept() === 'auto') problems.push('the layers do not come back');
  await press(page, 'Închide');
  await rest();
  if (await layers() !== ',,') problems.push(`something is left behind: ${await layers()}`);
  await context.close();
});

job('carol singers once a day', async () => {
  const { page, context } = await open(390, 844, 1, { hints: false, from: 'florea' });
  const knock = async (stays) => {
    await press(page, 'No, dă!');
    await page.locator('.screen.chest.came').waitFor();
    await page.clock.runFor(stays);
    const said = await page.locator('#notch.show').filter({ hasText: 'colindătorii' }).count();
    await page.goBack();
    await page.locator('.screen.cover').waitFor();
    return said;
  };
  await page.clock.setSystemTime(new Date(2026, 11, 28, 12));
  const came = [await knock(800), await knock(5000), await knock(5000)];
  await page.reload();
  await page.locator('.screen.cover').waitFor();
  await page.clock.setSystemTime(new Date(2026, 11, 28, 20));
  came.push(await knock(5000));
  await page.clock.setSystemTime(new Date(2026, 11, 29, 12));
  came.push(await knock(5000));
  if (came.join() !== '0,1,0,0,1') problems.push(`the carol singers came ${came}`);
  await context.close();
});

// Cards are put in order after they're dealt, a wrong one says no, and what was
// closed or tapped away is gone.
job('small things', async () => {
  const { page, context } = await open(390, 844, 1, { hints: false, from: 'florea', chatter: 'tace', light: 'aprinsa', lit: 'aprinsa' });
  await page.evaluate(() => { window.moves = []; const { animate } = Element.prototype; Element.prototype.animate = function noted(steps, how) { if (this.matches('.held')) window.moves.push(how.duration); return animate.call(this, steps, how); }; });
  await press(page, 'No, dă!');
  await catHome(page);
  await page.locator('.stands.pisica').click({ clickCount: 1 });
  for (let i = 0; i < 4; i++) await page.locator('.stands.pisica').click();
  // What was said about the cat, then the notch, each until it's tapped away. In
  // winter the carol singers may knock as well, with a board of their own.
  const boards = [];
  for (let i = 0; i < 6 && await page.locator('#notch.show').count(); i++) {
    boards.push(await page.locator('#notch').textContent());
    await page.locator('#notch.show button').click();
  }
  if (boards.filter((text) => /răboj/.test(text)).length !== 1 || await page.locator('#notch.show').count()) problems.push(`the boards were: ${boards.join(' | ')}`);
  await begin(page, 'Cruce');
  await playOn(page, 'card');
  const moves = await page.evaluate(() => window.moves);
  if (!moves.some((ms) => ms > 500)) problems.push(`the hand was not put in order: ${moves}`);
  // The lamp goes out when it's touched, and is lit again.
  const lamp = page.locator('.props .lampa-sus');
  const looks = [await lamp.getAttribute('src')];
  for (let i = 0; i < 2; i++) { await lamp.click(); looks.push(await lamp.getAttribute('src')); }
  if (looks.map((src) => src.includes('stinsa')).join() !== 'false,true,false') problems.push(`the lamp looks like ${looks}`);
  await page.getByRole('button', { name: 'Pauză', exact: true }).click();
  for (const [w, h] of [[844, 390], [1366, 650], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h });
    const [plank, sound] = await page.evaluate(() => ['.btn.plaque', '.setting'].map((one) => document.querySelector(`#overlay .pause ${one}`).getBoundingClientRect().width));
    if (Math.abs(plank - sound) > 2) problems.push(`${w}x${h} the sound is ${sound} wide under planks of ${plank}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${OUT}${w}-pause.png` });
  }
  await press(page, 'Continuă');
  await page.waitForFunction(() => !document.querySelector('#parting').firstElementChild);
  await context.close();
});

// What badea Vasile teaches of every other game, step by step.
for (const [w, h] of [[320, 568], [390, 844], [740, 360], [1366, 650]]) {
  job(`${w}x${h} every lesson`, async () => {
    const { page, context, look } = await open(w, h, w < 1000, { hints: false, from: 'florea' });
    await press(page, 'No, dă!');
    for (const [name, steps] of [['Șeptic', 6], ['Șaizeci și șase', 5], ['Șeptic american', 8], ['Douăzeci și unu', 3], ['Minți!', 4], ['Popa', 3]]) {
      if (name === 'Popa') await page.locator('.stool:not(.ghost) .sit').click();
      else await page.locator('.drawer .plate').getByText(name, { exact: true }).click();
      await press(page, 'Învață cu badea Vasile');
      await look(`${name}-lesson`);
      await press(page, 'Hai la masă');
      let done = 0;
      const over = page.locator('#overlay .sheet.round, #overlay .sheet.taught');
      for (let i = 0; i < 400 && !await over.count(); i++) {
        const next = page.locator('.held.advised, .btn.advised');
        if (await next.count()) {
          await look(`${name}-lesson-${++done}`);
          if (!await page.locator('.top .bubble').isVisible()) problems.push(`${w}x${h} ${name}: badea Vasile says nothing`);
          const card = await next.first().evaluate((el) => el.matches('.held'));
          await next.first().click(card ? { position: { x: 12, y: 30 } } : {});
        } else if (await page.locator('.panel:not([hidden]) .btn.red:not(.big)').getByText(/Mai departe|Vezi cine/).count()) await page.locator('.panel .btn.red').click();
        await page.clock.runFor(250);
      }
      if (done !== steps) problems.push(`${w}x${h} ${name}: ${done} steps instead of ${steps}`);
      if (!await over.count()) { problems.push(`${w}x${h} ${name}: the lesson never ends`); break; }
      await look(`${name}-lesson-end`);
      await press(page, 'Joacă o partidă');
      await press(page, 'Înapoi');
    }
    await context.close();
  });
}

// A round from the cover to its result without a mouse.
job('by the keyboard', async () => {
  const { page, context, look } = await open(1366, 650, 0, { hints: false, from: 'florea', chatter: 'tace' });
  const key = (name) => page.keyboard.press(name);
  const on = () => page.evaluate(() => document.activeElement?.textContent.trim() || document.activeElement?.getAttribute('aria-label') || '');
  await key('ArrowDown');
  if (await on() !== 'No, dă!') problems.push(`the first arrow goes to ${await on()}`);
  await key('Enter');
  await page.locator('.screen.chest').waitFor();
  const way = [];
  for (const name of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await key(name); way.push(await on()); }
  if (way.join() !== 'Cruce,Șeptic,Douăzeci și unu,Șeptic american,Cruce') problems.push(`the arrows go to ${way}`);
  await key('Enter');
  await page.locator('.screen.setup').waitFor();
  await page.locator('#app .foot .red').focus();
  await key('Enter');
  await page.locator('.screen.play').waitFor();
  await key('?');
  await look('keys');
  if (!await page.locator('#overlay .keys').count()) problems.push('no list of the keys');
  await key('Escape');
  let given = 0;
  for (let i = 0; i < 200; i++) {
    const now = await wait(page);
    if (now === 'round') break;
    if (now === 'bid') { const bat = await page.locator('.panel').getByText('Bat', { exact: true }).count(); await key(bat ? 'b' : await page.locator('.panel .btn:enabled').count() === 1 ? 'Enter' : 'p'); }
    else {
      const before = await page.locator('.held').count();
      await key('ArrowRight');
      if (!await page.evaluate(() => document.activeElement.matches('.held.can'))) { problems.push('an arrow does not reach a card'); break; }
      if (!given) await look('a card by the keyboard');
      await key('Enter');
      if (await page.locator('.held').count() < before) given++;
    }
    await page.clock.runFor(100);
  }
  if (!given || !await page.locator('#overlay .sheet.round').count()) problems.push(`by the keyboard ${given} cards were given`);
  await context.close();
});

// Over the whole screen, where the clock and the battery are the game's to show
// and nothing may be under them.
for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1133, 744]]) {
  job(`${w}x${h} the whole screen`, async () => {
    const { page, context, look } = await open(w, h, 1, { hints: false, from: 'florea' });
    const clear = async (name) => {
      await look(`full-${name}`);
      const under = await page.evaluate(() => {
        const line = document.getElementById('topline').getBoundingClientRect();
        if (!line.height) return ['the clock is not there'];
        return [...document.querySelectorAll('button, .slate, .box, .seat.top .name')].filter((el) => !el.closest('[inert], .scroll, #notch:not(.show)') && el.getClientRects().length && el.getBoundingClientRect().top + 1 < line.bottom).map((el) => `${el.textContent || el.ariaLabel} is under the clock`);
      });
      under.forEach((one) => problems.push(`${w}x${h} full-${name}: ${one}`));
    };
    await press(page, 'Setări');
    await page.getByRole('button', { name: 'Înfățișare' }).click();
    await page.getByRole('switch', { name: 'Pe tot ecranul' }).click();
    await page.waitForFunction(() => document.fullscreenElement && document.documentElement.classList.contains('full'));
    await page.setViewportSize({ width: w, height: h });
    if (!/^\d\d:\d\d$/.test(await page.locator('#clock').textContent())) problems.push('the clock is wrong');
    await clear('settings');
    await press(page, 'Închide');
    await clear('cover');
    await press(page, 'No, dă!');
    await clear('chest');
    await begin(page, 'Cruce');
    await wait(page);
    await clear('table');
    await page.evaluate(() => document.exitFullscreen());
    await page.waitForFunction(() => !document.documentElement.classList.contains('full'));
    // The next time it's asked for at the first touch.
    await page.reload();
    await page.locator('#app h1, #app .menu').first().waitFor();
    await page.mouse.click(5, 5);
    await page.waitForFunction(() => document.fullscreenElement);
    // The button by the title says so, and leaves it.
    await page.locator(".full-toggle[aria-pressed='true']").click();
    await page.locator(".full-toggle[aria-pressed='false']").waitFor();
    if (await page.evaluate(() => !!document.fullscreenElement)) problems.push('the button does not leave the whole screen');
    await context.close();
  });
}

// The first round with badea Vasile, a lock, a story and how you play.
for (const [w, h] of [[320, 568], [390, 844], [740, 360], [1366, 650]]) {
  job(`${w}x${h} the lesson`, async () => {
    const { page, context, look } = await open(w, h, 1, { speed: 'iute', hints: false, from: 'florea' });
    await page.evaluate(() => {
      localStorage.setItem('ghinda.wins.v1', JSON.stringify({ florea: 3 }));
      localStorage.setItem('ghinda.records.v1', JSON.stringify({ cruce: { mediu: [3, 5] } }));
      const weeks = Object.fromEntries(Array.from({ length: 30 }, (_, i) => {
        const day = new Date(Date.now() - i * 7 * 864e5);
        day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
        return [day.toISOString().slice(0, 10), { cruce: [(i * 7) % 5, 4 + ((i * 7) % 5)], septic: [i % 3, 3], bids: [2, 3 + (i % 3)], rounds: [3, 5] }];
      }));
      localStorage.setItem('ghinda.joc.v1', JSON.stringify({ weeks }));
    });
    await page.reload();
    await press(page, 'No, dă!');
    await page.locator('.drawer .plate').getByText('Cruce', { exact: true }).click();
    await press(page, 'Învață cu badea Vasile');
    await look('lesson');
    await press(page, 'Hai la masă');
    let given = 0;
    let bid = false;
    for (let i = 0; i < 300 && !await page.locator('#overlay .sheet.round').count(); i++) {
      const plank = page.locator('.panel:not([hidden]) .btn').getByText('2', { exact: true });
      if (await plank.count() && !bid) { await look('lesson-bid'); await plank.click(); bid = true; }
      const card = page.locator('.held.advised');
      if (await card.count()) {
        if (!await page.locator('.top .bubble').count()) problems.push(`${w}x${h} badea Vasile says nothing`);
        if (given === 0) await page.locator('.held:not(.advised)').first().click({ position: { x: 8, y: 24 } });
        await look(`lesson-${given}`);
        await card.click({ position: { x: 12, y: 30 } });
        given++;
      }
      await page.clock.runFor(200);
    }
    if (given !== 6) problems.push(`${w}x${h} the lesson has ${given} cards instead of 6`);
    await look('lesson-end');
    if (await page.evaluate(() => localStorage.getItem('ghinda.game.v1'))) problems.push('the lesson is kept as a game');
    await press(page, 'Joacă o partidă');
    await page.locator('.ways .btn').nth(1).click();
    // One with help, one without.
    for (const helped of [true, false]) {
      for (let i = 0; i < 90 && !await page.locator('.lock-foot .red').count(); i++) {
        await page.clock.runFor(300);
        const can = page.locator('.mine-card[aria-disabled="false"]');
        if (!await can.count()) continue;
        if (helped) { await press(page, 'Arată-mi'); await look('lock-help'); await page.locator('.mine-card.advised').click(); } else await can.last().click();
      }
      await look(`lock-${helped}`);
      if (helped && !await page.locator('.lock-status.opened').count()) problems.push(`${w}x${h} the lock doesn't open with the cards pointed out`);
      if (helped) {
        if ((await page.evaluate(() => JSON.parse(localStorage.getItem('ghinda.incuietori.v1') ?? '{"done":[]}'))).done.length) problems.push('a lock opened with help is counted');
        await press(page, 'Alege');
        await look('lock-list');
        await page.locator('.lock-no').nth(59).click();
        await look('lock-last');
      }
    }
    await page.goBack();
    if (!await page.locator('.setup').count()) problems.push('Back from a lock does not go to the page of the game');
    await press(page, 'Înapoi');
    await press(page, 'Harta');
    await look('map-lesson');
    await page.locator('.spot').first().click();
    await press(page, 'Povestea lui Florea');
    await look('story');
    await press(page, 'Închide');
    // The chest under a dialog is still the same one, not made anew.
    await page.evaluate(() => { document.querySelector('.chest .drawers').dataset.same = '1'; });
    while (await page.locator('#overlay .sheet').count()) await press(page, 'Închide');
    if (!await page.evaluate(() => document.querySelector('.chest .drawers').dataset.same)) problems.push('the chest was made anew under the map');
    await press(page, 'Recorduri');
    await press(page, 'Cum joci tu');
    await look('habits');
    await press(page, 'pe luni');
    await look('habits-months');
    await context.close();
  });
}
// The long ones first, or the last of them would run by itself at the end.
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const [part, parts] = (arg('shard') ?? '1/1').split('/').map(Number);
const mine = jobs.filter(({ name }) => !arg('only') || name.includes(arg('only'))).filter((_, i) => i % parts === part - 1);
if (!mine.length) problems.push('there is nothing to run');
const count = mine.length;
await Promise.all(Array.from({ length: Math.max(2, availableParallelism()) }, async () => {
  while (mine.length) {
    const { name, run } = mine.shift();
    const start = performance.now();
    await run().catch((err) => failed(name, err));
    console.log(`${((performance.now() - start) / 1000).toFixed(1).padStart(5)} s  ${name}`);
  }
}));
await browser.close();
server.close();
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
console.log(`All ${count} fine.`);
