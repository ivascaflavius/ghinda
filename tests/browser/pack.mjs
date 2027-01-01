// The two packs of cards.
import { begin, job, open, playOn, press, problems } from './harness.mjs';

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
