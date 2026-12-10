// End-to-end checks on the web build (sample data, no network): node scripts/e2e.mjs [dist] [screenshotDir]
// Build first: npm run build:web. Uses ?seed=N so deals and opponents are repeatable.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const dist = resolve(process.argv[2] || 'dist');
const shots = process.argv[3] ? resolve(process.argv[3]) : null;
if (shots) mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(dist, path.endsWith('/') ? path + 'index.html' : path);
  try {
    if (!file.startsWith(dist)) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(await readFile(join(dist, 'index.html')));
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const results = [];
const browser = await chromium.launch();
async function test(name, fn) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  try {
    await fn(page);
    results.push({ name, status: 'pass' });
    console.log('PASS', name);
  } catch (e) {
    results.push({ name, status: 'fail', detail: String(e.message || e).slice(0, 300) });
    console.log('FAIL', name, e.message);
  }
  await ctx.close();
}
const shot = async (page, name) => shots && page.screenshot({ path: join(shots, name + '.png') });
const tid = (page, id) => page.getByTestId(id);
const expectText = async (page, text) => page.getByText(text, { exact: false }).first().waitFor({ timeout: 8000 });

await test('REQ-001 Home: first launch shows 1,000 chips, 3 opponents, Play; Help and Settings open', async (page) => {
  await page.goto(base + '?seed=11');
  await expectText(page, 'Your chips');
  await expectText(page, '1,000');
  await expectText(page, 'You + 3 computer players');
  await expectText(page, 'Play money only · no real gambling · works offline');
  await shot(page, 'REQ-001_home_first_launch');
  await tid(page, 'open-help').click();
  await expectText(page, 'Hand rankings');
  await shot(page, 'REQ-006_help_entry');
  await tid(page, 'help-row-Hand rankings').click();
  await expectText(page, 'Royal Flush');
  await shot(page, 'REQ-006_help_rankings');
  await tid(page, 'help-tab-howto').click();
  await expectText(page, 'House rules');
  await shot(page, 'REQ-006_help_how_to_play');
  await tid(page, 'back').click();
  await tid(page, 'back').click();
  await tid(page, 'open-settings').click();
  await expectText(page, 'Animations');
  await shot(page, 'REQ-008_settings');
});

await test('REQ-001/002 Play with 2 opponents: table with you and 2 computer players, ante paid, 5 cards each', async (page) => {
  await page.goto(base + '?seed=11');
  await tid(page, 'opponents-2').click();
  await expectText(page, 'You + 2 computer players');
  await tid(page, 'play').click();
  await tid(page, 'seat-2').waitFor();
  if (await tid(page, 'seat-3').count()) throw new Error('more than 2 opponents seated');
  await expectText(page, 'everyone paid the 10-chip ante');
  await expectText(page, '990 chips');
  await shot(page, 'REQ-001_table_2_opponents');
  // opponent count is remembered
  await page.reload();
  await expectText(page, 'You + 2 computer players');
});

await test('REQ-003/004/005 a whole hand: betting buttons with amounts, draw, showdown or fold win, Next hand', async (page) => {
  await page.goto(base + '?seed=5');
  await tid(page, 'opponents-3').click();
  await tid(page, 'play').click();
  let sawBet = false, sawDraw = false, sawThinking = false;
  for (let step = 0; step < 80; step++) {
    if (await tid(page, 'result').count()) break;
    if (!sawThinking && (await page.getByText('is thinking…').count())) sawThinking = true;
    if (await tid(page, 'draw').count()) {
      sawDraw = true;
      await shot(page, 'REQ-002_draw');
      await tid(page, 'hand-card-3').click();
      await tid(page, 'hand-card-4').click();
      await expectText(page, '2 cards marked');
      await shot(page, 'REQ-002_draw_marked');
      await tid(page, 'draw').click();
    } else if (await tid(page, 'action-check').count()) {
      if (!sawBet) {
        await expectText(page, 'Nobody has bet yet');
        await shot(page, 'REQ-003_your_turn_nobody_bet');
        sawBet = true;
      }
      await tid(page, 'action-check').click();
    } else if (await tid(page, 'action-call').count()) {
      await shot(page, 'REQ-003_facing_a_bet');
      await tid(page, 'action-call').click();
    } else if (await tid(page, 'action-allin').count()) {
      await tid(page, 'action-allin').click();
    } else {
      await page.waitForTimeout(400);
    }
  }
  await tid(page, 'result').waitFor({ timeout: 10000 });
  if (!sawThinking) throw new Error('never saw an opponent thinking');
  await shot(page, 'REQ-005_hand_result');
  await tid(page, 'next-hand').click();
  await tid(page, 'result').waitFor({ state: 'detached' });
  console.log('   saw bet:', sawBet, 'draw:', sawDraw);
});

await test('REQ-002 draw limit: a 4th card is refused without a kept ace', async (page) => {
  // find a seed where the player's hand has no ace and the draw is reached by checking
  for (const seed of [3, 4, 6, 8, 9, 10, 12, 13]) {
    await page.goto(base + `?seed=${seed}`);
    await tid(page, 'opponents-1').click();
    await tid(page, 'play').click();
    for (let i = 0; i < 30 && !(await tid(page, 'draw').count()) && !(await tid(page, 'result').count()); i++) {
      if (await tid(page, 'action-check').count()) await tid(page, 'action-check').click();
      else if (await tid(page, 'action-call').count()) await tid(page, 'action-call').click();
      else await page.waitForTimeout(300);
    }
    if (!(await tid(page, 'draw').count())) continue;
    const labels = await page.locator('[data-testid^="hand-card-"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    if (labels.some((l) => l.startsWith('Ace'))) continue;
    for (const k of [0, 1, 2]) await tid(page, `hand-card-${k}`).click();
    await tid(page, 'hand-card-3').click();
    await expectText(page, 'You can draw up to 3 cards, or 4 if you keep an ace.');
    await shot(page, 'REQ-002_draw_refused');
    await expectText(page, '3 cards marked');
    return;
  }
  throw new Error('no suitable seed reached the draw');
});

await test('REQ-007 out of chips: refill sheet from Play, balance becomes 1,000', async (page) => {
  await page.goto(base + '?seed=2');
  await page.evaluate(() => localStorage.setItem('fcd.balance', JSON.stringify({ v: 1, balance: 6 })));
  await page.reload();
  await tid(page, 'out-of-chips').waitFor();
  await shot(page, 'REQ-007_home_out_of_chips');
  await tid(page, 'play').click();
  await expectText(page, "You're out of chips");
  await shot(page, 'REQ-007_refill_sheet');
  await tid(page, 'refill').click();
  await expectText(page, '990 chips');
  await expectText(page, '1,000 free chips added');
  await shot(page, 'REQ-007_after_refill');
  const saved = await page.evaluate(() => localStorage.getItem('fcd.balance'));
  if (!saved.includes('990')) throw new Error('balance not saved: ' + saved);
});

await test('REQ-008 settings are saved; animations off still plays', async (page) => {
  await page.goto(base + '?seed=7');
  await tid(page, 'open-settings').click();
  await tid(page, 'setting-animations').click();
  await tid(page, 'setting-sound').click();
  await expectText(page, 'Off');
  await shot(page, 'REQ-008_settings_off');
  const saved = await page.evaluate(() => localStorage.getItem('fcd.settings'));
  if (!saved.includes('"animations":false') || !saved.includes('"sound":false')) throw new Error('not saved: ' + saved);
  await tid(page, 'back').click();
  await tid(page, 'play').click();
  await tid(page, 'seat-1').waitFor();
  await tid(page, 'table-help').click();
  await expectText(page, 'Game paused');
  await shot(page, 'REQ-006_help_sheet_paused');
});

await browser.close();
server.close();
console.log(JSON.stringify(results));
process.exit(results.every((r) => r.status === 'pass') ? 0 : 1);
