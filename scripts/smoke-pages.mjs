import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { access, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'v3/package.json'));
const { chromium } = require('@playwright/test');
const output = path.join(root, 'output/pages-smoke');
const mode = process.env.PAGES_URL ? 'live' : 'local';
const report = { mode, url: null, routes: [], checks: [], screenshots: [], errors: [] };
const routes = ['', 'v3/', 'v11/'];
const retired = ['v1/', 'v2/', 'v4/', 'v4-ritual/', 'v5/', 'v6/', 'v2/drafts/'];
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
  for (const route of retired) {
    const response = await context.request.get(new URL(route, base).href, { timeout: 30000 });
    assert.equal(response.status(), 404, `Still published: ${route}`);
  }
  report.checks.push(`${retired.length} retired addresses are gone`);
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', event => { if (event.type() === 'error') report.errors.push(event.text()); });
  page.on('response', response => { if (response.status() >= 400) report.errors.push(`HTTP ${response.status()}: ${response.url()}`); });
  await page.goto(base, { waitUntil: 'networkidle' });
  assert.deepEqual(await page.locator('nav a').evaluateAll(links => links.map(a => new URL(a.href).pathname.split('/').at(-2))), ['v11', 'v3']);
  report.checks.push('The picker lists V11 and V3');
  for (const [name, width, height] of [['desktop', 1440, 900], ['phone', 390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const version of ['v3', 'v11']) {
      await page.goto(base, { waitUntil: 'networkidle' });
      await page.locator(`nav a[href$="/${version}/"]`).click();
      await page.waitForURL(`**/${version}/`);
      if (version === 'v11') await page.waitForFunction(() => document.querySelector('.stage')?.dataset.beat !== undefined, null, { timeout: 60000 });
      else await page.evaluate(async () => { await document.fonts.ready; });
      const size = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(size.document <= size.viewport + 1, `${version} ${name} overflow: ${JSON.stringify(size)}`);
      const image = `${mode}-${version}-${name}.png`;
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(output, image) });
      report.screenshots.push(image);
      report.checks.push(`${version} opens from the picker on ${name}`);
    }
  }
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
