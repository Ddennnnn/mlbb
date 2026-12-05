import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { formatTeams, roles } from '../assets/js/randomizer.mjs';

const modulePath = process.env.MLBB_PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const url = process.env.MLBB_TEST_URL ?? 'http://localhost/mlbb-team-randomizer/';
const browser = await chromium.launch({ executablePath: process.env.MLBB_BROWSER_PATH });
const errors = [];
const key = 'mlbb-team-randomizer:v1';

async function withPage(run, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (!response.ok() && response.status() !== 304) errors.push(`${response.status()} ${response.url()}`);
    });
    await page.clock.install();
    await page.goto(url);
    await run(page);
  } finally {
    await context.close();
  }
}

function saved(page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
}

function click(page, name) {
  return page.getByRole('button', { name, exact: true }).click();
}

async function rosterForm(page, count) {
  await page.locator('#team-count').fill(String(count));
  assert.equal(await page.locator('#total-players').textContent(), String(count * 5));
  await click(page, 'Buat Form Pemain');
  assert.equal(await page.locator('[data-player]').count(), count * 5);
}

async function fillRoster(page, count) {
  for (let lane = 0; lane < roles.length; lane++) {
    for (let slot = 0; slot < count; slot++) {
      await page.locator(`#player-${lane}-${slot}`).fill(`${roles[lane].name} ${slot + 1}`);
    }
  }
}

async function assertResults(page, count, expected) {
  assert.equal(await page.locator('.result-panel').count(), count);
  const cards = await page.locator('.result-panel').evaluateAll((panels) =>
    panels.map((panel) => Array.from(panel.querySelectorAll('li strong'), ({ textContent }) => textContent)));
  assert.deepEqual(cards, expected);
}

async function assertNoOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  assert.equal(dimensions.document, dimensions.viewport);
}

async function advanceTo(page, selector, text) {
  const target = page.locator(selector).filter({ hasText: text });
  for (let step = 0; step < 6; step++) {
    if (await target.count()) return;
    await page.clock.runFor(750);
  }
  assert.equal(await target.count(), 1, `Pengumuman tidak menampilkan ${text}`);
}

try {
  await withPage(async (page) => {
    await rosterForm(page, 2);
    await fillRoster(page, 2);
    await page.locator('#player-0-0').fill('  <Andi & Co>  ');
    await click(page, 'Generate Tim');
    const { teams } = await saved(page);
    assert.ok(teams.some((team) => team.includes('<Andi & Co>')));
    await click(page, 'Mulai Pengumuman');
    assert.equal(await page.locator('.arena h1').textContent(), 'Get Ready');
    await advanceTo(page, '.arena h1', 'Tim 01');
    assert.equal(await page.locator('.arena h1').textContent(), 'Tim 01');
    assert.deepEqual(await page.locator('.reveal-player strong').allTextContents(), teams[0]);
    await click(page, 'Pause');
    await page.clock.runFor(5000);
    assert.equal(await page.locator('.arena h1').textContent(), 'Tim 01');
    await click(page, 'Play');
    await advanceTo(page, '.arena h1', 'Tim 02');
    assert.equal(await page.locator('.arena h1').textContent(), 'Tim 02');
    assert.equal(await page.locator('.arena .scene').count(), 1);
    await click(page, 'Ulangi');
    await click(page, 'Ulangi');
    await advanceTo(page, '.arena h1', 'Tim 01');
    assert.equal(await page.locator('.arena h1').textContent(), 'Tim 01');
    await advanceTo(page, '.arena h1', 'Tim 02');
    await advanceTo(page, '#page-title', 'Final Team Lineup');
    await assertResults(page, 2, teams);
    await click(page, 'Copy Semua Hasil');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(clipboard.replace(/\r\n/g, '\n'), formatTeams(teams));
    await page.reload();
    await assertResults(page, 2, teams);
    await click(page, 'Reset Semua');
    await click(page, 'Batal');
    await assertResults(page, 2, teams);
    await click(page, 'Reset Semua');
    await page.getByRole('dialog').getByRole('button', { name: 'Reset Semua' }).click();
    await page.locator('#setup-form').waitFor();
    assert.equal(await saved(page), null);
    await page.reload();
    assert.equal(await page.locator('#team-count').inputValue(), '4');
    assert.equal(await saved(page), null);
  });
  console.log('PASS 2 tim, urutan, pause/play, replay berulang, selesai otomatis, copy, refresh, dan reset');

  await withPage(async (page) => {
    await rosterForm(page, 4);
    await fillRoster(page, 4);
    await page.evaluate(() => { Math.random = () => 0.999; });
    await click(page, 'Generate Tim');
    const original = (await saved(page)).teams;
    await page.locator('.method-card').filter({ hasText: 'Per Lane' }).click();
    await page.reload();
    assert.equal(await page.locator('input[name="mode"]:checked').inputValue(), 'lane');
    await click(page, 'Mulai Pengumuman');
    for (let index = 0; index < roles.length; index++) {
      await advanceTo(page, '.arena h1', roles[index].name);
      assert.equal(await page.locator('.arena h1').textContent(), roles[index].name);
      assert.deepEqual(await page.locator('.reveal-player strong').allTextContents(), original.map((team) => team[index]));
      assert.deepEqual(await page.locator('.reveal-player small').allTextContents(), ['Tim 01', 'Tim 02', 'Tim 03', 'Tim 04']);
    }
    await advanceTo(page, '#page-title', 'Final Team Lineup');
    await assertResults(page, 4, original);
    await click(page, 'Ulangi Pengumuman');
    assert.equal(await page.locator('.arena h1').textContent(), 'Get Ready');
    assert.equal((await saved(page)).mode, 'lane');
    await click(page, 'Skip pengumuman');
    await click(page, 'Ganti Metode');
    await page.locator('.method-card').filter({ hasText: 'Per Tim' }).click();
    assert.deepEqual((await saved(page)).teams, original);
    await click(page, 'Mulai Pengumuman');
    await page.reload();
    assert.equal(await page.locator('.arena h1').textContent(), 'Get Ready');
    await click(page, 'Skip pengumuman');
    await assertResults(page, 4, original);
    await page.evaluate(() => { Math.random = () => 0; });
    await click(page, 'Acak Ulang');
    const next = await saved(page);
    assert.equal(next.screen, 'methods');
    assert.notDeepEqual(next.teams, original);
    await click(page, 'Mulai Pengumuman');
    await click(page, 'Skip pengumuman');
    await assertResults(page, 4, next.teams);
  });
  console.log('PASS 4 tim, semua role berurutan, ubah metode, refresh panggung, skip, dan acak ulang');

  await withPage(async (page) => {
    await rosterForm(page, 10);
    await fillRoster(page, 10);
    await click(page, 'Generate Tim');
    const { teams } = await saved(page);
    await page.locator('.method-card').filter({ hasText: 'Per Lane' }).click();
    await click(page, 'Mulai Pengumuman');
    for (let lane = 0; lane < roles.length; lane++) {
      await advanceTo(page, '.arena h1', roles[lane].name);
      for (let batch = 0; batch < 2; batch++) {
        await advanceTo(page, '.scene-page', `Bagian ${batch + 1} / 2`);
        assert.equal(await page.locator('.arena h1').textContent(), roles[lane].name);
        assert.equal(await page.locator('.scene-page').textContent(), `Bagian ${batch + 1} / 2`);
        assert.deepEqual(await page.locator('.reveal-player strong').allTextContents(),
          teams.slice(batch * 5, batch * 5 + 5).map((team) => team[lane]));
      }
    }
    await advanceTo(page, '#page-title', 'Final Team Lineup');
    await assertResults(page, 10, teams);
  }, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  console.log('PASS 10 tim, panggung Per Lane berbagi bagian dengan reduced motion, dan hasil lengkap');

  await withPage(async (page) => {
    for (const count of ['0', '21', '4.5', 'dua', '', '2e1']) {
      await page.locator('#team-count').fill(count);
      await click(page, 'Buat Form Pemain');
      assert.equal(await page.locator('#count-error').isVisible(), true);
    }
    await rosterForm(page, 2);
    await click(page, 'Generate Tim');
    assert.equal(await page.locator('[data-player][aria-invalid="true"]').count(), 10);
    await fillRoster(page, 2);
    await page.locator('#player-0-1').fill('  EXPLANE 1  ');
    await click(page, 'Generate Tim');
    assert.equal(await page.locator('[data-player][aria-invalid="true"]').count(), 2);
    await page.locator('#player-0-1').fill('Midlane 1');
    await page.reload();
    assert.equal(await page.locator('#player-0-1').inputValue(), 'Midlane 1');
    await click(page, 'Generate Tim');
    assert.match(await page.getByRole('dialog').textContent(), /Midlane 1/);
    await click(page, 'Batal');
    await click(page, 'Generate Tim');
    await click(page, 'Tetap Generate');
    await page.locator('#methods-form').waitFor();
    await click(page, 'Kembali');
    await click(page, 'Kembali');
    await click(page, 'Tambah jumlah tim');
    await page.reload();
    assert.equal(await page.locator('#team-count').inputValue(), '3');
    await click(page, 'Buat Form Pemain');
    assert.equal(await page.locator('[data-player]').count(), 15);
    assert.equal(await page.locator('#player-0-1').inputValue(), 'Midlane 1');
    assert.equal(await page.locator('#player-0-2').inputValue(), '');
  });
  console.log('PASS validasi jumlah, nama kosong, duplikat, konfirmasi lintas role, resize, dan draft tersimpan');

  await withPage(async (page) => {
    const viewportWidths = [320, 390, 768, 1024, 1440];
    for (const width of viewportWidths) {
      await page.setViewportSize({ width, height: 850 });
      await assertNoOverflow(page);
    }
    await page.locator('#team-count').fill('20');
    await click(page, 'Buat Form Pemain');
    assert.equal(await page.locator('[data-player]').count(), 100);
    await fillRoster(page, 20);
    await page.locator('#player-0-0').fill('NamaPemain'.repeat(14));
    for (const width of viewportWidths) {
      await page.setViewportSize({ width, height: 850 });
      await assertNoOverflow(page);
    }
    await click(page, 'Generate Tim');
    await click(page, 'Mulai Pengumuman');
    await page.clock.runFor(2100);
    for (const width of viewportWidths) {
      await page.setViewportSize({ width, height: 750 });
      await assertNoOverflow(page);
    }
    await click(page, 'Skip pengumuman');
    await assertResults(page, 20, (await saved(page)).teams);
    for (const width of viewportWidths) {
      await page.setViewportSize({ width, height: 750 });
      await assertNoOverflow(page);
    }
    assert.equal(await page.locator('.result-panel').count(), 20);
  });
  console.log('PASS batas 20 tim, nama panjang, dan layout 320–1440 px');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
