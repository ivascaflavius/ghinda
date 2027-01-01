// What they say and teach.
import { begin, job, open, playOn, press, problems } from './harness.mjs';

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
