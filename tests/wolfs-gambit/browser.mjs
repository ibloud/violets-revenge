import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium, devices } from 'playwright';

const [workspace, tileFile] = process.argv.slice(2);
const require = createRequire(resolve(workspace, 'package.json'));
const express = require('express');
const { createTileLoadingRouter, hardenServer } = await import(require.resolve('@dasl/tile-server'));
const project = fileURLToPath(new URL('../../', import.meta.url));
const browserScript = await build({
  entryPoints: [fileURLToPath(new URL('./tile-browser-host.mjs', import.meta.url))],
  nodePaths: [resolve(workspace, 'node_modules')],
  bundle: true,
  format: 'esm',
  write: false,
});
const app = express();
let forbiddenNetworkRequests = 0;
app.get('/fixture', (_req, res) => res.type('html').send(`<!doctype html>
  <title>DASL interoperability test host</title>
  <h1 id="host-marker">Tile test host</h1><p id="error"></p>
  <button id="account">Use test player</button>
  <label><input id="approve" type="checkbox">Approve fixture saves</label>
  <output id="records">0</output><main id="mount"></main>
  <script type="module" src="/fixture.mjs"></script>`));
app.get('/fixture.mjs', (_req, res) => res.type('text/javascript').send(browserScript.outputFiles[0].text));
app.get('/wolfs-gambit.tile', async (_req, res) => res.type('application/octet-stream').send(await readFile(tileFile)));
app.get('/host-only', (_req, res) => {
  forbiddenNetworkRequests++;
  res.send('host fixture');
});
app.use(express.static(project));

const loading = express();
loading.use(createTileLoadingRouter('localhost'));
const servers = [];
async function serve(handler, harden = server => server) {
  const server = harden(createServer({ maxHeaderSize: 1024 * 1024 }, handler));
  servers.push(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server.address().port;
}

const expectText = async (scope, selector, value) => {
  await scope.locator(selector).filter({ hasText: value }).waitFor();
};
const playPath = '/review/wolfs-gambit/';
const saves = name => name.getByRole('button', { name: 'Request test save' });
const completion = name => name.getByRole('button', { name: 'Complete test encounter' });

let browser;
try {
  const port = await serve(app);
  const loadingPort = await serve(loading, hardenServer);
  const base = `http://127.0.0.1:${port}`;
  browser = await chromium.launch({
    executablePath: process.env.WOLF_TEST_CHROMIUM,
    args: ['--no-proxy-server'],
  });

  const touch = await browser.newContext({ ...devices['iPad Mini'], defaultBrowserType: undefined });
  const page = await touch.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(base + playPath);
  await page.getByRole('heading', { level: 1, name: /Violet’s Revenge/ }).waitFor();
  const review = page.frameLocator('#game');
  await review.getByLabel('Darts').tap();
  await completion(review).tap();
  await expectText(review, '#status[role="status"]', /Darts test encounter complete/);
  assert.equal(await saves(review).isVisible(), false);
  await page.getByLabel('Test player').selectOption('a');
  await expectText(review, '#character[role="status"]', /Tavern Scout/);

  await saves(review).tap();
  const dialog = page.getByRole('dialog', { name: 'Save this test encounter?' });
  await dialog.waitFor();
  const decline = dialog.getByRole('button', { name: 'Decline' });
  assert.equal(await decline.evaluate(el => document.activeElement === el), true);
  assert.equal(await decline.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
  await page.keyboard.press('Escape');
  await expectText(review, '#status', /Save declined/);
  assert.equal(await saves(review).evaluate(el => document.activeElement === el), true);

  await page.getByLabel('Simulate the next save failing').check();
  await saves(review).tap();
  await dialog.getByRole('button', { name: 'Approve test save' }).tap();
  await expectText(review, '#status', /Save failed/);
  await saves(review).tap();
  await dialog.getByRole('button', { name: 'Approve test save' }).tap();
  await expectText(review, '#status', /Test save accepted/);
  await expectText(page, '#host-status', /1 test save/);
  await saves(review).tap();
  await expectText(review, '#status', /Save rejected/);
  await page.getByLabel('Test player').selectOption('b');
  await expectText(review, '#character', /has no character/);

  await page.getByRole('link', { name: 'Play standalone' }).tap();
  await page.setViewportSize({ width: 320, height: 740 });
  const reflow = await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
    return document.documentElement.scrollWidth === window.innerWidth;
  });
  assert(reflow, 'Standalone viewport has horizontal overflow at 320px with 200% text.');
  await completion(page).focus();
  assert.equal(await completion(page).evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
  await page.keyboard.press('Enter');
  await expectText(page, '#status', /Chess test encounter complete/);
  assert.equal(await saves(page).isVisible(), false);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.getByRole('button', { name: 'Restart encounter' }).evaluate(el => document.activeElement === el), true);
  await page.keyboard.press('Enter');
  await expectText(page, '#status', /Ready to play/);
  await touch.close();
  console.log('Chromium: touch emulation, focus, keyboard, consent, retry, character and standalone reflow passed.');

  const tilePage = await browser.newPage();
  tilePage.setDefaultTimeout(16000);
  await tilePage.goto(`${base}/fixture?loader=${loadingPort}`);
  const tile = tilePage.frameLocator('#mount > iframe').frameLocator('iframe').frameLocator('iframe');
  try {
    await completion(tile).click();
  } catch (error) {
    console.error('DASL browser frame URLs:', tilePage.frames().map(frame => frame.url()));
    console.error('DASL host error:', await tilePage.locator('#error').textContent());
    throw error;
  }
  await expectText(tile, '#who', /Guest play/);
  await tilePage.getByRole('button', { name: 'Use test player' }).click();
  await expectText(tile, '#who', /alice.example/);
  await expectText(tile, '#character', /Tavern Scout/);
  await saves(tile).click();
  await expectText(tile, '#status', /Save declined/);
  await tilePage.getByLabel('Approve fixture saves').check();
  await saves(tile).click();
  await expectText(tile, '#status', /Test save accepted/);
  await expectText(tilePage, '#records', '1');
  const access = await tile.locator('main').evaluate(async (_main, hostOrigin) => {
    let hostDOMBlocked = false;
    try { void top.document; } catch { hostDOMBlocked = true; }
    const unlisted = await fetch('/unlisted').then(response => response.status);
    const hostFetchBlocked = await fetch(hostOrigin + '/host-only', { mode: 'no-cors' }).then(
      () => false, () => true,
    );
    return { hostDOMBlocked, unlisted, hostFetchBlocked };
  }, base);
  assert.deepEqual(access, { hostDOMBlocked: true, unlisted: 404, hostFetchBlocked: true });
  assert.equal(forbiddenNetworkRequests, 0);
  console.log('Chromium: CAR loaded with DASL; Game Host Kit identity, character and saves crossed tp-data. Host DOM and cross-origin request were blocked; unlisted resource returned 404.');
} finally {
  await browser?.close();
  await Promise.all(servers.map(server => new Promise(resolve => server.close(resolve))));
}
