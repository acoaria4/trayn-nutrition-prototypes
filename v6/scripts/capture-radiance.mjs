import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPreviewServer } from './serve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(path.join(root, 'v2', 'package.json'));
const { chromium } = require('playwright');
const output = path.join(root, 'output', 'playwright', 'v6');
await mkdir(output, { recursive: true });
let executablePath = process.env.BROWSER_EXECUTABLE;
if (!executablePath) {
  for (const candidate of ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']) {
    try { await access(candidate); executablePath = candidate; break; } catch {}
  }
}
if (!executablePath) throw new Error('Set BROWSER_EXECUTABLE to an installed Chromium browser.');
let server;
let url = process.env.V6_URL;
if (!url) {
  server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${server.address().port}/v6/`;
}
const browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = { url, captures: [], errors: [] };
let activePage;
async function capture(page, prefix, stage) {
  await page.waitForTimeout(650);
  const file = `${prefix}-radiance-metal-${stage}.png`;
  await page.screenshot({ path: path.join(output, file), fullPage: false });
  const state = await page.evaluate(() => ({ ui: window.__TRAYN_V6__, hero: window.__TRAYN_SCENE__, story: window.__TRAYN_STORY_SCENE__ }));
  report.captures.push({ file, state });
}
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    activePage = page;
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('console', event => { if (event.type() === 'error') report.errors.push(event.text()); });
    page.on('response', response => { if (response.status() >= 400) report.errors.push(`HTTP ${response.status()}: ${response.url()}`); });
    const prefix = viewport.width === 390 ? 'phone' : 'desktop';
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => window.__TRAYN_V6__?.sceneReady || window.__TRAYN_V6__?.sceneError, null, { timeout: 20000 });
    assert.equal(await page.evaluate(() => window.__TRAYN_V6__.sceneError), null);
    await page.locator('button[data-product="radiance"]').first().click();
    await page.waitForFunction(() => window.__TRAYN_SCENE__?.selected === 'radiance' && Math.abs(window.__TRAYN_SCENE__.actors.find(actor => actor.id === 'radiance').position[0]) < 0.05);
    await capture(page, prefix, 'hero');

    for (const [stage, selector, composition] of [['chapter', '.radiance-art', 'single'], ['closing', '.closing-product-stage', 'closing']]) {
      await page.locator(selector).evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => window.__TRAYN_V6__.storySceneReady || window.__TRAYN_V6__.storySceneError, null, { timeout: 20000 });
      assert.equal(await page.evaluate(() => window.__TRAYN_V6__.storySceneError), null);
      await page.waitForFunction(({ selector, composition }) => document.querySelector(selector)?.contains(document.querySelector('#story-product-canvas')) && window.__TRAYN_STORY_SCENE__?.composition === composition, { selector, composition });
      await capture(page, prefix, stage);
    }
    await context.close();
  }
  assert.deepEqual(report.errors, []);
} catch (error) {
  report.errors.push(error.stack || error.message);
  process.exitCode = 1;
  if (activePage && !activePage.isClosed()) await activePage.screenshot({ path: path.join(output, 'radiance-metal-failure.png') });
} finally {
  await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await writeFile(path.join(output, 'radiance-metal-captures.json'), `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ captures: report.captures.map(item => item.file), errors: report.errors }, null, 2));
