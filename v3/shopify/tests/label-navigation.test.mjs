import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium, webkit } from '@playwright/test';
import { createRenderer } from '../scripts/preview.mjs';

const chrome = process.env.PLAYWRIGHT_CHROME_PATH
  ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
  : ['win32', 'darwin'].includes(process.platform) ? { channel: 'chrome' } : {};

for (const [name, engine, width, height] of [
  ['keyboard', chromium, 1440, 900],
  ['touch', webkit, 320, 568],
]) {
  test(`Label navigation by ${name} opens the selected printed row and tracks panning`, async () => {
    const html = await createRenderer({ available: true, retailContent: true }).renderPage();
    const browser = await engine.launch(engine === chromium ? chrome : {});
    try {
      const page = await browser.newPage({
        viewport: { width, height }, isMobile: engine === webkit, hasTouch: engine === webkit,
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(6000);
      await page.route('**/*', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname.startsWith('/assets/')) return route.fulfill({ path: pathname.slice(1) });
        return route.fulfill({ body: html, contentType: 'text/html' });
      });
      await page.goto('https://theme.test/');
      await page.evaluate(() => document.fonts.ready);
      const dialog = page.locator('#pack-inspector[open]');
      const image = dialog.locator('[data-inspector-image]');
      const mark = dialog.locator('.inspector-highlight');
      const canvas = dialog.locator('.inspector-canvas');
      const indicator = dialog.locator('.inspector-position span');
      const activate = locator => engine === webkit ? locator.tap() : locator.press('Enter');
      const section = id => dialog.locator(`[data-label-region="${id}"]`);
      for (const [key, centre] of [['energy', 1402], ['carbohydrate', 1493], ['protein', 1446]]) {
        const link = page.locator(`[data-label-row="${key}"]`);
        assert.match(await link.getAttribute('href'), /label-manufacturer-blank\.webp/);
        assert.equal(await link.getAttribute('aria-haspopup'), 'dialog');
        await link.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await activate(link);
        await image.evaluate(el => el.decode());
        assert.equal(await section('nutrition').getAttribute('aria-pressed'), 'true');
        const frame = await canvas.boundingBox();
        const label = await image.boundingBox();
        const row = await mark.boundingBox();
        assert.ok(row.y >= frame.y && row.y + row.height <= frame.y + frame.height);
        assert.ok(Math.abs(row.y + row.height / 2 - (label.y + centre / 3600 * label.height)) < 1);
        if (key !== 'protein') {
          await page.keyboard.press('Escape');
          await dialog.waitFor({ state: 'hidden' });
          if (engine === chromium) assert.ok(await link.evaluate(el => el === document.activeElement));
        }
      }
      for (const [key, left, top, right, bottom] of [
        ['amino', 1082, 1219, 2158, 1912],
        ['directions', 185, 2300, 1210, 2710],
        ['nutrition', 222, 1219, 1068, 1883],
      ]) {
        await activate(section(key));
        assert.equal(await section(key).getAttribute('aria-pressed'), 'true');
        assert.ok(await mark.isHidden());
        const frame = await canvas.boundingBox();
        const label = await image.boundingBox();
        assert.ok(label.x + left / 2711 * label.width >= frame.x &&
          label.x + right / 2711 * label.width <= frame.x + frame.width &&
          label.y + top / 3600 * label.height >= frame.y &&
          label.y + bottom / 3600 * label.height <= frame.y + frame.height, key);
      }
      const before = await indicator.boundingBox();
      await canvas.evaluate(el => { el.scrollLeft = el.scrollWidth; });
      await page.waitForFunction(start =>
        document.querySelector('.inspector-position span').getBoundingClientRect().x > start + 5, before.x);
      await activate(dialog.locator('.zoom-toggle'));
      assert.ok(await indicator.isHidden());
      await activate(section('amino'));
      assert.ok(await indicator.isVisible());
      await activate(dialog.locator('[data-inspector-view="front"]'));
      assert.ok(await section('amino').isHidden());
      assert.ok(await indicator.isHidden());
      assert.match(await dialog.locator('[data-inspector-label-image]').getAttribute('href'), /back-label\.pdf/);
    } finally {
      await browser.close();
    }
  });
}
