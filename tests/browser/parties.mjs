// The fair, the evening and the game of the day.
import { ADDRESS, begin, catHome, job, open, playOn, press, problems, wait } from './harness.mjs';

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
