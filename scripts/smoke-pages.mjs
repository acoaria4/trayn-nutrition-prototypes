import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { access, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'v2/package.json'));
const { chromium } = require('playwright');
const output = path.join(root, 'output/pages-smoke');
const mode = process.env.PAGES_URL ? 'live' : 'local';
const report = { mode, url: null, routes: [], checks: [], screenshots: [], errors: [] };
const routes = ['', 'v1/', 'v2/', 'v3/', 'v4/', 'v4-ritual/', 'v5/', 'v6/', 'v11/', 'v5/proof/', 'v5/a-proof/', 'v5/route-proof/', 'v2/drafts/', 'v2/drafts/quiet.html', 'v2/drafts/tension.html', 'v2/drafts/flavour.html'];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary' };
let server, browser;
await mkdir(output, { recursive: true });
try {
  let base = process.env.PAGES_URL;
  if (!base) {
    const dist = path.join(root, 'dist');
    const prefix = '/trayn-nutrition-prototypes/';
    server = createServer(async (request, response) => {
      try {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        if (!pathname.startsWith(prefix)) { response.writeHead(404).end(); return; }
        let filename = path.resolve(dist, pathname.slice(prefix.length) || 'index.html');
        if (filename !== dist && !filename.startsWith(dist + path.sep)) { response.writeHead(403).end(); return; }
        if ((await stat(filename)).isDirectory()) filename = path.join(filename, 'index.html');
        const bytes = await readFile(filename);
        response.writeHead(200, { 'Content-Type': types[path.extname(filename)] || 'application/octet-stream' });
        response.end(bytes);
      } catch { response.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}${prefix}`;
  }
  base = base.endsWith('/') ? base : base + '/';
  report.url = base;
  let executablePath;
  for (const candidate of [process.env.BROWSER_EXECUTABLE, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean)) {
    try { await access(candidate); executablePath = candidate; break; } catch {}
  }
  browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true, args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  for (const route of routes) {
    const response = await context.request.get(new URL(route, base).href, { timeout: 30000 });
    assert.equal(response.status(), 200, `Missing route: ${route || '/'}`);
    assert.match(await response.text(), /<main\b/, `No page content at ${route || '/'}`);
    report.routes.push({ route: route || '/', status: response.status() });
  }
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', event => { if (event.type() === 'error') report.errors.push(event.text()); });
  page.on('response', response => { if (response.status() >= 400) report.errors.push(`HTTP ${response.status()}: ${response.url()}`); });
  await page.goto(new URL('v6/', base).href, { waitUntil: 'networkidle' });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForFunction(() => window.__TRAYN_V6__?.sceneReady && window.__TRAYN_SCENE__?.frames > 0, null, { timeout: 30000 });
  assert.equal(await page.evaluate(() => window.__TRAYN_V6__.sceneError), null);
  report.checks.push('V6 rendered its actual 3D stage beneath the Pages prefix');
  for (const id of ['whey', 'yeast', 'radiance']) {
    const button = page.locator(`button[data-product="${id}"]`);
    await button.click();
    await page.waitForFunction(id => window.__TRAYN_V6__?.selected === id && window.__TRAYN_SCENE__?.selected === id && Math.abs(window.__TRAYN_SCENE__.actors.find(actor => actor.id === id).position[0]) < 0.3, id);
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('#active-product-title').textContent(), new RegExp(id, 'i'));
    const action = await page.locator('#active-product-action').getAttribute('href');
    if (id === 'whey') assert.match(action, /traynnutrition\.com\/products\/trayn-whey-rich-chocolate/);
    else {
      assert.equal(action, `#${id}`);
      assert.match(await page.locator('#active-product-status').textContent(), /in development/i);
    }
    report.checks.push(`Selected ${id} with the correct identity and action`);
  }
  const desktopImage = `${mode}-desktop.png`;
  await page.screenshot({ path: path.join(output, desktopImage) });
  report.screenshots.push(desktopImage);
  await page.locator('.radiance-art').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.__TRAYN_V6__?.storySceneReady && window.__TRAYN_V6__.storyProduct === 'radiance' && window.__TRAYN_STORY_SCENE__?.frames > 0 && document.querySelector('.radiance-art.story-scene-ready #story-product-canvas'), null, { timeout: 30000 });
  assert.equal(await page.evaluate(() => window.__TRAYN_V6__.storySceneError), null);
  report.checks.push('Radiance chapter rendered the shared 3D product view');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction(() => window.__TRAYN_SCENE__?.viewport.width === 390);
  const width = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(width.document <= width.viewport + 1, `Phone overflow: ${JSON.stringify(width)}`);
  report.checks.push('390px phone has no horizontal overflow');
  const phoneImage = `${mode}-phone.png`;
  await page.screenshot({ path: path.join(output, phoneImage) });
  report.screenshots.push(phoneImage);
  assert.deepEqual(report.errors, [], 'Browser, console or HTTP errors occurred');
} catch (error) {
  report.errors.push(error.message);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await writeFile(path.join(output, `${mode}-report.json`), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ mode, routes: report.routes.length, checks: report.checks.length, errors: report.errors, output }, null, 2));
