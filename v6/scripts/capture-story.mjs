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
const captures = [];
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => window.__TRAYN_V6__?.sceneReady || window.__TRAYN_V6__?.sceneError);
    const prefix = viewport.width === 390 ? 'phone' : 'desktop';
    for (const [name, selector] of [['whey-story', '#whey'], ['yeast-story', '#yeast'], ['radiance-story', '#radiance'], ['closing', '.site-footer']]) {
      await page.locator(selector).evaluate(element => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await page.waitForLoadState('networkidle');
      await page.waitForFunction(() => window.__TRAYN_V6__?.storySceneReady || window.__TRAYN_V6__?.storySceneError, null, { timeout: 20000 });
      await page.waitForTimeout(450);
      const filename = `${prefix}-${name}.png`;
      await page.screenshot({ path: path.join(output, filename), fullPage: false });
      captures.push(filename);
    }
    await context.close();
  }
} finally {
  await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await writeFile(path.join(output, 'story-captures.json'), `${JSON.stringify({ url, captures }, null, 2)}\n`);
}
console.log(JSON.stringify({ captures, output }, null, 2));
