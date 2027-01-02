// Whole games, and what happens at the table.
import { ADDRESS, begin, job, open, playOn, press, problems, wait } from './harness.mjs';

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
    await press(page, name === 'Cruce' ? 'Încă una' : 'Revanșa'); // in two it's the same thing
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
  const American = await import('../../js/games/american.js');
  const { DECK_32 } = await import('../../js/deck.js');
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

// The page after a game: what's new on the tally stick, what's closest from
// here, and the same people once more, who remember how it went.
job('the end and the rematch', async () => {
  for (const [width, height, touch] of [[320, 568, 1], [390, 844, 1], [568, 320, 1], [844, 390, 1], [1366, 650, 0]]) for (const won of [true, false]) {
    const { page, context, look } = await open(width, height, touch, { hints: false, from: 'vasile', rules: 'deloc', chatter: 'molcom' });
    await page.evaluate(async (won) => {
      const { app } = await import('/js/app.js');
      const Progress = await import('/js/progress.js');
      const Raboj = await import('/js/raboj.js');
      const { today } = await import('/js/flow/saved.js');
      Progress.addWin('florea');
      ['vasile', 'florea', 'ileana'].forEach((id) => Progress.noteMeeting(id, won, today()));
      Raboj.carve('prima', 'intoarcere', 'mustata');
      app.ending = { game: 'cruce', hans: { match: 1, rounds: [] }, sat: null, code: 'x', path: null, won, level: 'mediu', earned: null, title: 'X', party: null, bear: false, daily: null, sides: ['Noi', 'Ei'], score: won ? [11, 10] : [4, 11], standing: null,
        notches: won ? ['intoarcere', 'mustata'] : [], cutting: won, lines: ['vasile', 'florea', 'ileana'].map((id) => ({ id, glad: !won, face: 'vesel', line: 'No!' })), cry: null,
        again: { id: 'cruce', people: [null, 'vasile', 'florea', 'ileana'], guest: 'florea', level: 'mediu', options: (await import('/js/games/cruce.js')).DEFAULTS } };
      (await import('/js/view.js')).go('end');
    }, won);
    await look(`end-${won ? 'won' : 'lost'}`);
    if (await page.locator('.crowned').count() !== (won ? 1 : 0)) problems.push(`${width}x${height}: the garland is not where it should be`);
    if (await page.locator('.newly .deep').count() !== (won ? 2 : 0)) problems.push(`${width}x${height}: the new notches are not on the stick`);
    if (!await page.locator('.ahead').count()) problems.push(`${width}x${height}: nothing is ahead`);
    await press(page, 'Revanșa');
    await page.locator('.table').waitFor();
    await page.locator('.bubble:not([hidden])').first().waitFor({ timeout: 4000 }).catch(() => {});
    const names = await page.locator('.seat .name').allTextContents();
    if (names.join() !== 'badea Vasile,Florea,Ileana') problems.push(`${width}x${height}: others came for the rematch: ${names}`);
    const said = await page.locator('.bubble:not([hidden])').allTextContents();
    if (!said.join().startsWith('Adineauri')) problems.push(`${width}x${height}: nobody remembers: ${said}`);
    await context.close();
  }
});

// At Minți! the card that wasn't believed is turned over, and nobody says what
// it was before it's seen.
job('the card turned over', async () => {
  for (const speed of ['normal', 'iute']) {
    const { page, context } = await open(390, 844, 1, { speed, hints: false, from: 'florea', partner: 'aron', ritual: false, rules: 'deloc', chatter: 'tace' });
    await press(page, 'No, dă!');
    await begin(page, 'Minți!', null, ['trei']);
    let seen = false;
    for (let i = 0; i < 200 && !seen; i++) {
      await page.clock.runFor(100);
      const accuse = page.locator('.panel:not([hidden]) .btn.red.handed:enabled');
      if (await accuse.count()) await accuse.click();
      else if (await page.locator('.panel:not([hidden]) .btn.true').count()) await page.locator('.panel .btn.true').first().click();
      seen = await page.locator('.revealed').count() > 0;
    }
    if (!seen) { problems.push(`${speed}: no card was turned over`); await context.close(); continue; }
    if (await page.locator('.banner.show').count()) problems.push(`${speed}: it is told before it is seen`);
    await page.clock.runFor(1000);
    if (!await page.locator('.revealed').count() || !await page.locator('.banner.show').count()) problems.push(`${speed}: it is not told while the card is there`);
    await context.close();
  }
});
