import assert from 'node:assert/strict';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createPreviewServer } from './serve.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = path.resolve(projectRoot, '..');
const require = createRequire(path.join(repositoryRoot, 'v2', 'package.json'));
const { chromium } = require('playwright');
const outputRoot = path.join(repositoryRoot, 'output', 'playwright', 'v6');
await mkdir(outputRoot, { recursive: true });
await access(path.join(projectRoot, 'dist', 'index.html'));
const candidates = [process.env.BROWSER_EXECUTABLE, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
let executablePath;
for (const candidate of candidates) { try { await access(candidate); executablePath = candidate; break; } catch {} }
if (!executablePath) throw new Error('No browser found. Set BROWSER_EXECUTABLE to an installed Chromium browser.');
let ownedServer;
let url = process.env.V6_URL;
if (!url) {
  ownedServer = createPreviewServer();
  await new Promise(resolve => ownedServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${ownedServer.address().port}/v6/`;
}
const browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
const report = { url, browser: path.basename(executablePath), checks: [], screenshots: [], errors: [] };
let activePage;
const fail = message => { report.errors.push(message); };
const settle = page => page.evaluate(() => new Promise(resolve => { let frames = 0; const next = () => ++frames > 35 ? resolve() : requestAnimationFrame(next); requestAnimationFrame(next); }));
async function openContext(options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  activePage = page;
  page.on('pageerror', error => fail(`Page error: ${error.message}`));
  page.on('console', event => { if (event.type() === 'error') fail(`Console: ${event.text()} (${event.location().url || 'unknown source'})`); });
  page.on('response', response => { if (response.status() >= 400) fail(`HTTP ${response.status()}: ${response.url()}`); });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  if (options.javaScriptEnabled !== false) {
    await page.waitForFunction(() => Boolean(window.__TRAYN_V6__), null, { timeout: 15000 });
    await page.waitForFunction(() => window.__TRAYN_V6__.sceneReady || window.__TRAYN_V6__.sceneError, null, { timeout: 20000 });
    const state = await page.evaluate(() => window.__TRAYN_V6__);
    assert.equal(state.sceneError, null, `Scene failed: ${state.sceneError}`);
    assert.equal(state.sceneReady, true, 'The 3D scene did not become ready.');
  }
  return { context, page };
}
async function screenshot(page, filename) {
  await settle(page);
  await page.screenshot({ path: path.join(outputRoot, filename), fullPage: false });
  report.screenshots.push(filename);
}
async function assertNoOverflow(page, label) {
  const metrics = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, offenders: Array.from(document.querySelectorAll('body *')).filter(el => { const rect = el.getBoundingClientRect(); const style = getComputedStyle(el); return style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && (rect.left < -2 || rect.right > innerWidth + 2); }).slice(0, 8).map(el => ({ tag: el.tagName, class: String(el.className).slice(0, 80) })) }));
  assert.ok(metrics.scrollWidth <= metrics.width + 1, `${label} has horizontal overflow: ${JSON.stringify(metrics)}`);
  report.checks.push(`${label}: no document overflow`);
}
async function select(page, id) {
  const button = page.locator(`button[data-product="${id}"]`).first();
  await button.click();
  await page.waitForFunction(value => document.documentElement.dataset.product === value, id);
  await page.waitForFunction(value => {
    const scene = window.__TRAYN_SCENE__;
    const actor = scene?.actors.find(item => item.id === value);
    return scene?.selected === value && actor && Math.abs(actor.position[0]) < 0.3;
  }, id);
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  assert.match((await page.locator('#active-product-title').textContent()) || '', new RegExp(id === 'radiance' ? 'radiance' : id, 'i'));
  const action = await page.locator('#active-product-action').getAttribute('href');
  if (id === 'whey') assert.match(action || '', /traynnutrition\.com\/products\/trayn-whey-rich-chocolate/);
  else {
    assert.doesNotMatch(action || '', /checkout|\/cart|traynnutrition\.com\/products/);
    assert.match((await page.locator('#active-product-status').textContent()) || '', /in development/i);
  }
  report.checks.push(`Selection ${id}: theme, identity, state and appropriate action`);
}

try {
  const { context, page } = await openContext({ viewport: { width: 1440, height: 900 } });
  await assertNoOverflow(page, 'Desktop 1440');
  await screenshot(page, 'desktop-opening.png');
  for (const id of ['yeast', 'radiance', 'whey']) { await select(page, id); await screenshot(page, `desktop-${id}.png`); }
  await page.locator('#motion-toggle').click();
  assert.equal(await page.evaluate(() => window.__TRAYN_V6__.paused), true);
  const pausedFrames = await page.evaluate(() => window.__TRAYN_SCENE__.frames);
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => window.__TRAYN_SCENE__.frames), pausedFrames, 'Paused scene continued rendering ambient animation.');
  await page.locator('#motion-toggle').click();
  await page.waitForFunction(frames => window.__TRAYN_SCENE__.frames > frames, pausedFrames);
  report.checks.push('Product selection moves the selected 3D actor into focus; movement pause stops and resumes rendering');
  await page.locator('button[data-product="radiance"]').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.documentElement.dataset.product === 'radiance');
  report.checks.push('Keyboard Enter selects a product');
  await page.locator('#label').scrollIntoViewIfNeeded();
  for (const view of ['back', 'label', 'front']) {
    await page.locator(`[data-pack-view="${view}"]`).click();
    assert.match((await page.locator('#pack-image').getAttribute('src')) || '', new RegExp(view === 'front' ? 'whey-protein' : `whey-${view}`));
  }
  const details = page.locator('details.retail-product-detail').first();
  await details.locator('summary').click();
  assert.equal(await page.locator('details.retail-product-detail table').count(), 4);
  assert.match((await details.textContent()) || '', /Protein \(dry basis\)/);
  await screenshot(page, 'desktop-label.png');
  report.checks.push('Native pack gallery and four printed tables remain accessible');
  await context.close();

  for (const viewport of [{ width: 1280, height: 800 }, { width: 768, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 740 }]) {
    const entry = await openContext({ viewport });
    await assertNoOverflow(entry.page, `Viewport ${viewport.width}x${viewport.height}`);
    await screenshot(entry.page, `opening-${viewport.width}.png`);
    if (viewport.width === 390) {
      for (const id of ['yeast', 'radiance', 'whey']) { await select(entry.page, id); await screenshot(entry.page, `phone-${id}.png`); }
      await entry.page.locator('#label').scrollIntoViewIfNeeded();
      await screenshot(entry.page, 'phone-label.png');
    }
    await entry.context.close();
  }
  const reduced = await openContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  assert.equal(await reduced.page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
  assert.equal(await reduced.page.evaluate(() => window.__TRAYN_V6__.paused), true);
  await select(reduced.page, 'yeast');
  await screenshot(reduced.page, 'reduced-motion.png');
  report.checks.push('Reduced motion keeps selection and the scene in a paused presentation');
  await reduced.context.close();
  const staticView = await openContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  assert.ok(await staticView.page.getByRole('heading', { name: /yeast/i }).count());
  assert.ok(await staticView.page.getByRole('heading', { name: /radiance/i }).count());
  assert.equal(await staticView.page.locator('details.retail-product-detail table').count(), 4);
  await assertNoOverflow(staticView.page, 'No JavaScript phone');
  await staticView.page.screenshot({ path: path.join(outputRoot, 'phone-no-javascript.png') });
  report.screenshots.push('phone-no-javascript.png');
  report.checks.push('No JavaScript preserves all product headings, WHEY disclosures and static content');
  await staticView.context.close();
  assert.deepEqual(report.errors, [], 'Browser errors or missing assets were reported.');
} catch (error) {
  report.errors.push(error.stack || error.message);
  if (activePage && !activePage.isClosed()) {
    try {
      await activePage.screenshot({ path: path.join(outputRoot, 'failure.png'), fullPage: false });
      report.screenshots.push('failure.png');
    } catch {}
  }
  process.exitCode = 1;
} finally {
  await browser.close();
  if (ownedServer) await new Promise(resolve => ownedServer.close(resolve));
  await writeFile(path.join(outputRoot, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ checks: report.checks.length, screenshots: report.screenshots.length, errors: report.errors, report: path.join(outputRoot, 'report.json') }, null, 2));
