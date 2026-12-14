import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium, webkit } from '@playwright/test';
import { createRenderer } from '../scripts/preview.mjs';

const chrome = process.env.PLAYWRIGHT_CHROME_PATH
  ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
  : ['win32', 'darwin'].includes(process.platform) ? { channel: 'chrome' } : {};

for (const [name, engine, width, js, reducedMotion] of [
  ['desktop', chromium, 1440, true, 'no-preference'],
  ['WebKit phone', webkit, 390, true, 'reduce'],
  ['no JavaScript', chromium, 390, false, 'no-preference'],
]) {
  test(`${name}: label invitation leads to the back and serving comparison`, async () => {
    const html = await createRenderer({ available: true, retailContent: true }).renderPage();
    const browser = await engine.launch(engine === chromium ? chrome : {});
    try {
      const page = await browser.newPage({ viewport: { width, height: 844 }, javaScriptEnabled: js, reducedMotion });
      page.setDefaultTimeout(6000);
      await page.route('**/*', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname.startsWith('/assets/')) return route.fulfill({ path: pathname.slice(1) });
        return route.fulfill({ body: html, contentType: 'text/html' });
      });
      await page.goto('https://theme.test/');
      const invitation = page.locator('.mindset-copy a[href="#packaging"]');
      const compare = page.locator('#packaging a[href="#label-nutrition"]');
      const front = page.locator('[data-study-view="front"]');
      const back = page.locator('[data-study-view="back"]');
      const read = page.locator('#packaging .study-views [data-study-read]');
      const inspect = page.locator('[data-study-inspect]');
      await invitation.click();
      await page.waitForURL('**/#packaging');
      assert.equal(await back.getAttribute('aria-current'), 'true');
      assert.equal(await inspect.getAttribute('href'), await back.getAttribute('href'));
      assert.match(await read.getAttribute('href'), /belgian-chocolate-wpc-back-label\.pdf/);
      await page.waitForFunction(() => {
        const image = document.querySelector('[data-study-back]');
        return image.naturalWidth > 0 && getComputedStyle(image).opacity === '1';
      });
      if (width < 900) {
        await page.waitForFunction(() => {
          const rect = selector => document.querySelector(selector).getBoundingClientRect();
          const controls = rect('#packaging .study-views');
          return controls.top >= rect('.packaging-art').bottom && controls.bottom <= innerHeight &&
            controls.bottom < rect('#packaging .chapter-copy p').top;
        });
      }
      if (js) {
        await inspect.click();
        assert.equal(await page.locator('#pack-inspector[open]').getAttribute('data-view'), 'back');
        await page.keyboard.press('Escape');
        await front.press('Enter');
        assert.equal(await front.getAttribute('aria-current'), 'true');
        assert.equal(await inspect.evaluate(a => a.href), await front.evaluate(a => a.href));
        await read.press('Enter');
        const dialog = page.locator('#pack-inspector[open]');
        assert.equal(await dialog.getAttribute('data-view'), 'label');
        assert.equal(await dialog.locator('.zoom-toggle').getAttribute('aria-pressed'), 'true');
        assert.equal(await dialog.locator('[data-inspector-view="label"]').getAttribute('aria-pressed'), 'true');
        assert.match(await dialog.locator('[data-inspector-image]').getAttribute('src'), /label-manufacturer-blank\.webp/);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.activeElement.matches('[data-study-read]'));
        assert.equal(await front.getAttribute('aria-current'), 'true');
        await invitation.press('Enter');
        assert.equal(await back.getAttribute('aria-current'), 'true');
      }
      await compare.click();
      await page.waitForURL('**/#label-nutrition');
      assert.ok(await page.locator('#label-nutrition').isVisible());
      const summary = page.locator('#label-nutrition .nutrition-comparison');
      const per100 = summary.locator('[data-basis="100g"]');
      const serving = summary.locator('[data-basis="serving"]');
      assert.equal(await page.locator('#full-nutrition').evaluate(el => el.open), false);
      assert.deepEqual(await serving.allTextContents(), ['Per serving · 33 g', '134.00 kcal', '23.00 g', '6.00 g']);
      assert.deepEqual(await per100.allTextContents(), ['Per 100 g', '402 kcal', '69 g', '18 g']);
      assert.ok(await serving.first().isVisible());
      if (js && width < 900) {
        assert.ok(await per100.first().isHidden());
        await page.locator('[name="nutrition-basis"][value="100g"]').check();
        assert.equal(await page.locator('[data-label-tabs]').getAttribute('data-nutrition-basis'), '100g');
        assert.ok(await per100.nth(2).isVisible());
        assert.ok(await serving.nth(2).isHidden());
        await page.locator('#full-nutrition summary').click();
        assert.ok(await page.locator('#full-nutrition th[data-basis="100g"]').isVisible());
        assert.ok(await page.locator('#full-nutrition th[data-basis="serving"]').isHidden());
        await page.setViewportSize({ width: 900, height: 844 });
        assert.ok(await serving.nth(2).isVisible());
        assert.ok(await per100.nth(2).isVisible());
        await page.setViewportSize({ width, height: 844 });
      } else {
        assert.equal(await summary.locator('td:visible').count(), 6);
        assert.ok(await per100.first().isVisible());
        assert.ok(await summary.evaluate(el => el.scrollWidth === el.clientWidth));
        await page.locator('#full-nutrition summary').click();
        for (const basis of ['100g', 'serving']) {
          assert.ok(await page.locator(`#full-nutrition th[data-basis="${basis}"]`).isVisible());
        }
      }
      if (js) {
        await page.locator('[data-label-tab][href="#label-ingredients"]').click();
        await compare.click();
        assert.ok(await page.locator('#label-nutrition').isVisible());
      } else {
        assert.match(await front.getAttribute('href'), /front-retail\.webp/);
      }
      await page.goBack();
      await page.waitForURL('**/#packaging');
    } finally {
      await browser.close();
    }
  });
}

for (const [name, engine, sizes] of [
  ['Chrome', chromium, [[320, 568], [320, 640], [390, 844], [402, 681]]],
  ['WebKit', webkit, [[320, 568], [390, 844]]],
]) {
  test(`${name} phones: pack views fit and the sticky cart clears newly opened directions`, async () => {
    const renderer = createRenderer({ available: true, retailContent: true });
    const home = await renderer.renderPage();
    const product = await renderer.renderPage('product');
    const browser = await engine.launch(engine === chromium ? chrome : {});
    try {
      for (const [width, height] of sizes) {
        const page = await browser.newPage({
          viewport: { width, height }, isMobile: true, hasTouch: true,
          reducedMotion: engine === webkit ? 'reduce' : 'no-preference',
        });
        page.setDefaultTimeout(6500);
        await page.route('**/*', route => {
          const { pathname } = new URL(route.request().url());
          if (pathname.startsWith('/assets/')) return route.fulfill({ path: pathname.slice(1) });
          return route.fulfill({ body: pathname === '/' ? home : product, contentType: 'text/html' });
        });
        await page.goto('https://theme.test/');
        await page.evaluate(() => document.fonts.ready);
        const serving = page.locator('.hero-serving');
        assert.ok(await serving.isVisible());
        assert.match(await serving.innerText(), /23 g protein \(dry basis\)\s+per serving of about 33 g/i);
        const facts = await serving.boundingBox();
        const pack = await page.locator('.hero-product-pose').boundingBox();
        assert.ok(facts.y + facts.height <= pack.y + pack.height * .05, 'Serving text clears the visible pouch');
        const amount = page.locator('.nutrition-comparison [data-basis="serving"] .nutrition-amount');
        assert.equal(await amount.textContent(), '33 g');
        assert.ok(await amount.evaluate(el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getClientRects().length === 1 && range.getBoundingClientRect().right <= innerWidth;
        }), 'Keep the serving size and its unit on one line');
        // Walk past the purchase form as a shopper would. Jumping straight
        // from the hero can leave the sticky purchase bar unobserved.
        await page.locator('.purchase-actions').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await page.locator('.mindset-copy a[href="#packaging"]').click();
        await page.waitForURL('**/#packaging');
        await page.locator('[data-mobile-purchase]').waitFor({ state: 'visible' });
        await page.waitForFunction(() => {
          const controls = document.querySelector('#packaging .study-views').getBoundingClientRect();
          const header = document.querySelector('.study-header').getBoundingClientRect();
          const cart = document.querySelector('[data-mobile-purchase]').getBoundingClientRect();
          return controls.top >= header.bottom && controls.bottom <= cart.top;
        });
        const controls = await page.locator('#packaging .study-views a').evaluateAll(links =>
          links.map(a => a.getBoundingClientRect().toJSON()));
        assert.equal(controls.length, 3);
        assert.ok(controls.every(c => c.top === controls[0].top && c.height >= 44 && c.left >= 0 && c.right <= width));
        await page.locator('[data-study-read]').tap();
        const label = page.locator('#pack-inspector[open][data-view="label"]');
        await label.waitFor();
        const image = label.locator('[data-inspector-image]');
        await image.evaluate(img => img.decode());
        assert.ok(await image.evaluate(img => {
          const frame = img.parentElement.getBoundingClientRect();
          const rect = img.getBoundingClientRect();
          const left = rect.left + 0.085 * rect.width;
          const right = rect.left + 0.395 * rect.width;
          const top = rect.top + 0.35 * rect.height;
          return left >= frame.left && right <= frame.right && top > frame.top && top < frame.bottom;
        }), 'Nutrition columns are in view at the initial zoom');
        await label.locator('.zoom-toggle').tap();
        assert.equal(await label.locator('.zoom-toggle').getAttribute('aria-pressed'), 'false');
        await label.locator('.zoom-toggle').tap();
        assert.equal(await label.locator('.zoom-toggle').getAttribute('aria-pressed'), 'true');
        await label.locator('.inspector-close').tap();
        assert.ok(await label.isHidden());
        await page.goto('https://theme.test/products/trayn-whey-rich-chocolate');
        await page.evaluate(() => document.fonts.ready);
        const size = page.locator('.purchase-copy .eyebrow');
        assert.ok(await size.isVisible());
        assert.match(await size.textContent(), /500 g \/ 15 servings/);
        assert.ok((await size.boundingBox()).y < (await page.locator('.quantity-stepper').boundingBox()).y);
        const summary = page.locator('.retail-product-detail > summary').last();
        await summary.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.locator('[data-mobile-purchase]').waitFor({state:'visible'});
        await summary.focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => {
          const rect = selector => document.querySelector(selector).getBoundingClientRect();
          const open = document.querySelector('.retail-product-detail[open]');
          if (!open) return false;
          const top = open.querySelector('summary').getBoundingClientRect().top;
          const header = rect('.study-header').bottom;
          return top >= header && top <= header + 15;
        });
        const directions = await page.locator('.retail-product-detail[open] ol').boundingBox();
        const cart = await page.locator('[data-mobile-purchase]').boundingBox();
        assert.ok(directions.y + directions.height <= cart.y - 8, JSON.stringify({ width, height, directions, cart }));
        assert.ok(await summary.evaluate(el => document.activeElement === el));
        await page.keyboard.press('Space');
        await page.waitForFunction(() => !document.querySelector('.retail-product-detail[open]'));
        assert.ok(await summary.evaluate(el => document.activeElement === el));
        await page.close();
      }
    } finally {
      await browser.close();
    }
  });
}
