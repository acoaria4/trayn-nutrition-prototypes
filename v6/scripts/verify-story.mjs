import assert from 'node:assert/strict';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPreviewServer } from './serve.mjs';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(path.join(repositoryRoot, 'v2', 'package.json'));
const { chromium } = require('playwright');
const outputRoot = path.join(repositoryRoot, 'output', 'playwright', 'v6');
await mkdir(outputRoot, { recursive: true });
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
const browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
const report = { url, checks: [], samples: [], screenshots: [], errors: [] };
const hosts = [
  { selector: '.whey-art', id: 'whey', composition: 'single' },
  { selector: '.yeast-art', id: 'yeast', composition: 'single' },
  { selector: '.radiance-art', id: 'radiance', composition: 'single' },
  { selector: '.closing-product-stage', id: null, composition: 'closing' },
];
let activePage;

async function open(options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  activePage = page;
  page.on('pageerror', error => report.errors.push(`Page error: ${error.message}`));
  page.on('console', event => { if (event.type() === 'error') report.errors.push(`Console: ${event.text()} (${event.location().url || 'unknown source'})`); });
  page.on('response', response => { if (response.status() >= 400) report.errors.push(`HTTP ${response.status()}: ${response.url()}`); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.__TRAYN_V6__?.sceneReady || window.__TRAYN_V6__?.sceneError, null, { timeout: 20000 });
  assert.equal(await page.evaluate(() => window.__TRAYN_V6__.sceneError), null);
  // The secondary renderer is deliberately lazy; enter its first real host.
  await page.locator('.whey-art').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForFunction(() => window.__TRAYN_V6__?.storySceneReady || window.__TRAYN_V6__?.storySceneError, null, { timeout: 20000 });
  assert.equal(await page.evaluate(() => window.__TRAYN_V6__.storySceneError), null);
  assert.equal(await page.locator('#story-product-canvas').count(), 1, 'There must be exactly one secondary canvas.');
  assert.equal(await page.locator('#product-canvas').count(), 1, 'The original hero canvas must remain present.');
  return { context, page };
}

async function sample(page, host, progress, expectedProgress = progress) {
  const destination = await page.locator(host.selector).evaluate((element, desired) => {
    const box = element.getBoundingClientRect();
    const documentTop = box.top + scrollY;
    return documentTop - innerHeight + desired * (innerHeight + box.height);
  }, progress);
  await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), destination);
  await page.waitForFunction(({ selector, composition, id }) => {
    const canvas = document.querySelector('#story-product-canvas');
    const hostElement = document.querySelector(selector);
    const scene = window.__TRAYN_STORY_SCENE__;
    return canvas && hostElement?.contains(canvas) && scene?.visible && scene.composition === composition && (!id || scene.selected === id);
  }, host, { timeout: 15000 });
  await page.waitForFunction(value => Math.abs(window.__TRAYN_STORY_SCENE__.storyProgress - value) < 0.012, expectedProgress, { timeout: 15000 });
  // Allow the bounded actor pose to catch up after the scroll target settles.
  await page.waitForTimeout(400);
  const state = await page.evaluate(() => {
    const scene = window.__TRAYN_STORY_SCENE__;
    const canvas = document.querySelector('#story-product-canvas');
    return { ...scene, canvasWidth: canvas.clientWidth, canvasHeight: canvas.clientHeight, canvasParent: canvas.parentElement.className, canvasCount: document.querySelectorAll('#story-product-canvas').length };
  });
  assert.equal(state.canvasCount, 1);
  assert.equal(state.composition, host.composition);
  const visibleActors = state.actors.filter(actor => actor.visible);
  if (host.composition === 'closing') assert.deepEqual(visibleActors.map(actor => actor.id).sort(), ['radiance', 'whey', 'yeast']);
  else assert.deepEqual(visibleActors.map(actor => actor.id), [host.id]);
  report.samples.push({ host: host.selector, requestedProgress: progress, state });
  return state;
}

async function capture(page, filename) {
  await page.screenshot({ path: path.join(outputRoot, filename), fullPage: false });
  report.screenshots.push(filename);
}
function difference(a, b) {
  return Math.max(...Object.keys(a).map(key => Math.abs(a[key] - b[key])));
}

try {
  const desktop = await open({ viewport: { width: 1440, height: 900 } });
  const whey = hosts[0];
  const start = await sample(desktop.page, whey, 0.35);
  await capture(desktop.page, 'desktop-whey-progress-35.png');
  const detail = await sample(desktop.page, whey, 0.65);
  await capture(desktop.page, 'desktop-whey-progress-65.png');
  const reverse = await sample(desktop.page, whey, 0.35);
  const pose = state => state.actors.find(actor => actor.id === 'whey').pose;
  const forwardDifference = difference(pose(start), pose(detail));
  const reverseDifference = difference(pose(start), pose(reverse));
  assert.ok(forwardDifference > 0.035, `Scroll did not meaningfully change the bounded base pose: ${forwardDifference}`);
  assert.ok(reverseDifference < 0.035, `Reverse scroll did not restore the base pose: ${reverseDifference}`);
  report.checks.push(`Scroll changes and reverses actual base pose (forward ${forwardDifference.toFixed(4)}, reverse residual ${reverseDifference.toFixed(4)})`);
  for (const host of hosts.slice(1)) { await sample(desktop.page, host, 0.5); await capture(desktop.page, `desktop-secondary-${host.id || 'closing'}.png`); }
  report.checks.push('One secondary canvas reparents across all four hosts with correct single/closing identities');

  await desktop.page.locator('#label .label-layout').evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await desktop.page.waitForFunction(() => !window.__TRAYN_STORY_SCENE__.visible);
  await desktop.page.waitForTimeout(100);
  const offscreenFrames = await desktop.page.evaluate(() => window.__TRAYN_STORY_SCENE__.frames);
  await desktop.page.waitForTimeout(250);
  assert.equal(await desktop.page.evaluate(() => window.__TRAYN_STORY_SCENE__.frames), offscreenFrames, 'The offscreen secondary scene continued rendering.');
  report.checks.push('Secondary rendering stops while all product-art hosts are offscreen');

  for (const view of ['back', 'label', 'front']) {
    await desktop.page.locator(`[data-pack-view="${view}"]`).click();
    const image = await desktop.page.locator('#pack-image').getAttribute('src');
    const link = await desktop.page.locator('#pack-open').getAttribute('href');
    assert.match(image || '', new RegExp(view === 'front' ? 'whey-protein' : `whey-${view}`));
    assert.equal(link, image, 'The open-image link must follow the selected printed pack view.');
  }
  const labelDetails = desktop.page.locator('details.retail-product-detail').first();
  if (!(await labelDetails.evaluate(element => element.open))) await labelDetails.locator('summary').click();
  assert.equal(await desktop.page.locator('details.retail-product-detail table').count(), 4);
  assert.equal(await labelDetails.evaluate(element => element.open), true);
  report.checks.push('Printed pack gallery, open-image links and native disclosures remain usable after every 3D chapter');

  await sample(desktop.page, whey, 0.5);
  await desktop.page.locator('#story-motion-toggle').click();
  assert.equal(await desktop.page.evaluate(() => window.__TRAYN_V6__.paused), true);
  assert.equal(await desktop.page.evaluate(() => window.__TRAYN_SCENE__.paused), true);
  const paused = await sample(desktop.page, whey, 0.65, 0.5);
  assert.equal(paused.paused, true);
  const pausedFrames = paused.frames;
  await desktop.page.waitForTimeout(250);
  assert.equal(await desktop.page.evaluate(() => window.__TRAYN_STORY_SCENE__.frames), pausedFrames, 'Paused story scene continued ambient rendering.');
  const pausedSecondPosition = await sample(desktop.page, whey, 0.35, 0.5);
  assert.ok(difference(pose(paused), pose(pausedSecondPosition)) < 0.001);
  await desktop.page.locator('#story-motion-toggle').click();
  const resumed = await sample(desktop.page, whey, 0.35);
  assert.equal(resumed.paused, false);
  assert.ok(resumed.frames > pausedFrames);
  report.checks.push('Global pause settles the story at a static readable midpoint and resumes live rendering');
  await desktop.context.close();

  const phone = await open({ viewport: { width: 390, height: 844 } });
  for (const host of hosts) {
    const state = await sample(phone.page, host, 0.5);
    const width = await phone.page.evaluate(() => innerWidth);
    assert.ok(state.canvasWidth <= width, 'Secondary canvas exceeds the phone viewport.');
    assert.equal(await phone.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    if (host.composition === 'closing') {
      for (const actor of state.actors.filter(actor => actor.visible)) {
        const box = actor.screenBounds;
        assert.ok(box && box.left >= -2 && box.right <= state.canvasWidth + 2 && box.top >= -2 && box.bottom <= state.canvasHeight + 2, `Closing product ${actor.id} exceeds its phone canvas: ${JSON.stringify(box)}`);
      }
    }
    await capture(phone.page, `phone-secondary-${host.id || 'closing'}.png`);
  }
  report.checks.push('All three closing products fit the phone canvas; each product host remains within document width');
  await phone.context.close();

  const reduced = await open({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  for (const host of hosts) {
    const state = await sample(reduced.page, host, 0.5, 0.5);
    assert.equal(state.reducedMotion, true);
    const frames = state.frames;
    await reduced.page.waitForTimeout(150);
    assert.equal(await reduced.page.evaluate(() => window.__TRAYN_STORY_SCENE__.frames), frames);
  }
  await capture(reduced.page, 'reduced-motion-secondary-closing.png');
  report.checks.push('Reduced motion preserves all product compositions without ambient rendering');
  await reduced.context.close();
  assert.deepEqual(report.errors, [], 'Secondary scene browser errors were reported.');
} catch (error) {
  report.errors.push(error.stack || error.message);
  process.exitCode = 1;
  if (activePage && !activePage.isClosed()) {
    try { await capture(activePage, 'secondary-failure.png'); } catch {}
  }
} finally {
  await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await writeFile(path.join(outputRoot, 'story-motion-report.json'), `${JSON.stringify(report, null, 2)}\n`);
}
console.log(JSON.stringify({ checks: report.checks.length, captures: report.screenshots.length, errors: report.errors, report: path.join(outputRoot, 'story-motion-report.json') }, null, 2));
