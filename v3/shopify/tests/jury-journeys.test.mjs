import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createRenderer } from '../scripts/preview.mjs';
import { readPosterWords } from './poster-motion.mjs';

const origin = 'https://theme.test';
const output = 'artifacts/v3-fixes/checks';
const chrome = process.env.PLAYWRIGHT_CHROME_PATH
  ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
  : ['win32', 'darwin'].includes(process.platform) ? { channel: 'chrome' } : {};

// Real page loads, including browser history, with a local theme and an empty cart.
async function openStore(t, { width = 1440, height = 900, mobile = false } = {}) {
  const browser = await chromium.launch(chrome);
  t.after(() => browser.close());
  await mkdir(output, { recursive: true });
  const site = createRenderer({ available: true, retailContent: true });
  const { globals } = site;
  globals.shop.url = origin;
  globals.shop.policies = ['Privacy policy', 'Refund policy', 'Shipping policy', 'Terms of service', 'Contact information']
    .map(title => ({ title, body: 'Test policy', url: '/policies/' + title.toLowerCase().replaceAll(' ', '-') }));
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(7000);
  const pages = new Map([['/', 'index'], [globals.product.url, 'product'], [globals.collection.url, 'collection']]);
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const html = body => route.fulfill({ contentType: 'text/html', body });
    if (url.origin !== origin) return route.abort();
    if (url.pathname.startsWith('/assets/')) return route.fulfill({ path: url.pathname.slice(1) });
    if (url.pathname === '/cart.js') return route.fulfill({ json: globals.cart });
    if (url.pathname === '/cart') return html(await site.renderPage('cart'));
    if (url.pathname === '/missing') {
      return route.fulfill({ status: 404, contentType: 'text/html', body: await site.renderPage('404') });
    }
    if (url.searchParams.get('section_id') === 'cart-content') {
      return html(await site.engine.renderFile('sections/cart-content.liquid'));
    }
    if (pages.has(url.pathname)) return html(await site.renderPage(pages.get(url.pathname)));
    return route.fulfill({ status: 404 });
  });
  return { page, site, product: origin + globals.product.url, shop: origin + globals.collection.url };
}

test('refund email stays tappable and shows a stable pointer and keyboard response', async t => {
  const { page, site } = await openStore(t);
  const path = '/policies/refund-policy';
  const { shop, request } = site.globals;
  const body = '<p>Please email ' + shop.email + ' with your order number.</p>';
  shop.refund_policy = { body, url: path };
  Object.assign(request, { path, page_type: 'policy' });
  const html = await site.engine.renderFile('layout/theme.liquid', {
    content_for_layout: '<div class="shopify-policy__body"><div class="rte">' + body + '</div></div>',
  });
  await page.route(origin + path, route => route.fulfill({ body: html, contentType: 'text/html' }));
  await page.goto(origin + path);
  await page.evaluate(() => document.fonts.ready);
  const email = page.getByRole('link', { name: shop.email, exact: true });
  assert.equal(await email.getAttribute('href'), 'mailto:' + shop.email);
  const rest = await email.boundingBox();
  const waitForRule = expanded => page.waitForFunction(full => {
    const style = getComputedStyle(document.querySelector('.refund-email'), '::after');
    const scale = new DOMMatrix(style.transform).a;
    return full ? scale >= .99 : scale < .5;
  }, expanded);
  await waitForRule(false);
  await email.hover();
  await waitForRule(true);
  assert.deepEqual(await email.boundingBox(), rest);
  await page.mouse.move(0, 0);
  await waitForRule(false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.press('Tab');
  await email.focus();
  await waitForRule(true);
  assert.ok(await email.evaluate(el => el.matches(':focus-visible') &&
    getComputedStyle(el, '::after').transitionDuration === '0s' &&
    getComputedStyle(el.querySelector('svg')).transform === 'none'));
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 640 });
    const box = await email.boundingBox();
    assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= width);
    assert.ok(await email.evaluate(el => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return [y + 2, y + height - 2].every(top => el.contains(document.elementFromPoint(x + width / 2, top)));
    }));
  }
});

test('quantity minus is disabled at one and has pointer and keyboard feedback at two', async t => {
  const { page, product } = await openStore(t);
  await page.goto(product);
  const stepper = page.locator('[data-product-form] .quantity-stepper');
  const number = stepper.locator('input');
  const minus = stepper.locator('[data-quantity-adjust="-1"]');
  const fill = () => minus.evaluate(el => getComputedStyle(el).backgroundColor);
  const capture = name => stepper.screenshot({ path: output + '/quantity-' + name + '.png', animations: 'disabled' });
  assert.equal(await number.inputValue(), '1');
  assert.ok(await minus.isDisabled());
  await capture('minimum');
  await stepper.locator('[data-quantity-adjust="1"]').click();
  assert.equal(await number.inputValue(), '2');
  assert.ok(await minus.isEnabled());
  await page.mouse.move(0, 0);
  await capture('enabled');
  const base = await fill();
  await minus.hover();
  await capture('hover');
  assert.notEqual(await fill(), base);
  await page.mouse.move(0, 0);
  await number.focus();
  await page.keyboard.press('Shift+Tab');
  await capture('keyboard');
  assert.ok(await minus.evaluate(el => el.matches(':focus-visible')));
  assert.notEqual(await fill(), base);
  await page.keyboard.press('Enter');
  assert.equal(await number.inputValue(), '1');
  assert.ok(await minus.isDisabled());
});

test('cart drawer closes in place and restores scroll and focus without adding history entries', async t => {
  const { page } = await openStore(t);
  await page.goto(origin + '/#purchase');
  await page.waitForSelector('.has-hero-motion');
  await page.waitForFunction(() => Math.abs(document.querySelector('#purchase').getBoundingClientRect().top
    - document.querySelector('.study-header').offsetHeight) < 24);
  const trigger = page.locator('[data-cart-open]');
  const location = () => page.evaluate(() => ({ url: window.location.href, y: scrollY, length: history.length }));
  const before = await location();
  assert.ok(before.y > 0);
  for (const how of ['escape', 'button']) {
    // Locator.click scrolls the document to center the already-visible
    // sticky header before pointerdown. Use real pointer or keyboard input.
    if (how === 'escape') {
      const box = await trigger.boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    } else {
      assert.ok(await trigger.evaluate(el => el === document.activeElement));
      await page.keyboard.press('Enter');
    }
    await page.waitForFunction(() => document.querySelector('#cart-drawer').open
      && document.querySelector('[data-cart-status]').textContent === '');
    assert.deepEqual(await location(), before);
    if (how === 'escape') await page.keyboard.press('Escape');
    else await page.locator('[data-cart-close]').click();
    await page.waitForFunction(() => !document.querySelector('#cart-drawer').open
      && document.activeElement.matches('[data-cart-open]'));
    assert.deepEqual(await location(), before);
  }
});

test('browser Back restores the product gallery after a genuine navigation home', async t => {
  const { page, shop, product } = await openStore(t);
  await page.goto(shop);
  await page.locator('.collection-link').click();
  await page.waitForURL(product + '**');
  await page.locator('.header-brand').click();
  await page.waitForURL(origin + '/');
  await page.locator('.hero-opening').waitFor();
  await page.goBack();
  await page.waitForURL(product + '**');
  await page.waitForFunction(() => document.querySelector('.retail-gallery img')?.naturalWidth > 0);
  assert.ok(await page.locator('.retail-gallery').isVisible());
  assert.ok(await page.locator('[data-add-button]').isVisible());
});

test('shop follows the desktop opening copy and the label invitation stays with GET BUILT', async t => {
  const { page } = await openStore(t);
  await page.goto(origin);
  await page.waitForSelector('.has-hero-motion');
  for (const [width,height] of [[912,1050], [1366,620], [1440,900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => Math.abs(document.querySelector('.hero-scene').offsetHeight
      + document.querySelector('.study-header').offsetHeight - innerHeight) < 2);
    const bounds = await page.evaluate(() => {
      const shop = document.querySelector('.hero-scroll');
      const intro = document.querySelector('.hero-intro').getBoundingClientRect();
      const style = getComputedStyle(shop);
      return { gap: shop.getBoundingClientRect().top - intro.bottom,
        size: parseFloat(style.fontSize), weight: Number(style.fontWeight) };
    });
    assert.ok(bounds.gap >= 30 && bounds.gap <= 65, JSON.stringify({width, bounds}));
    assert.ok(bounds.size >= 15 && bounds.weight >= 600);
    const hero = page.locator('.hero-intro');
    assert.ok(await hero.isVisible());
    assert.match(await hero.innerText(), /23 g protein \(dry basis\).*0 g added sugar per serving \(about 33 g\)[\s\S]*15 servings of Belgian Chocolate per 500 g pack/);
    await page.waitForFunction(() => {
      const poster = document.querySelector('.mindset-poster');
      const { holdStart, holdEnd, motionStart } = poster.dataset;
      if (!holdStart) return false;
      const midpoint = (Number(holdStart) + Number(holdEnd)) / 2;
      scrollTo({ top: midpoint, behavior: 'instant' });
      const expected = (midpoint - motionStart) / (holdEnd - motionStart);
      return Math.abs(Number(poster.dataset.motionProgress) - expected) < .04
        && document.querySelector('.mindset-copy .study-link').getBoundingClientRect().bottom < innerHeight;
    });
    const distance = await page.evaluate(() => document.querySelector('.mindset-copy').getBoundingClientRect().top
      - document.querySelector('.mindset-poster').getBoundingClientRect().bottom);
    assert.ok(distance > 0 && distance < 30, String(distance));
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    // Finish the reverse scroll before resizing the pinned scene for the next width.
    await page.waitForFunction(() => scrollY === 0 && getComputedStyle(document.querySelector('.hero-opening')).opacity === '1');
  }
});

test('native poster starts fully inside the frame on narrow phones and wide touchscreens', async t => {
  const { page } = await openStore(t, { width: 320, height: 568, mobile: true });
  for (const [width, height] of [[320,568], [390,844], [1024,1366]]) {
    await page.setViewportSize({ width, height });
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    // Chrome can resolve fonts before it has sampled the scroll timeline.
    // Check both words once the browser has assigned their animation times.
    await page.waitForFunction(() => [...document.querySelectorAll('.mindset-word')].every(word =>
      word.getAnimations().some(a => a.animationName === 'mobile-word-enter' && a.currentTime != null)));
    const [get, built] = await readPosterWords(page);
    assert.ok(get.x < -10 && built.x > 10, JSON.stringify({ width, get, built }));
  }
});

test('empty cart and missing page leave room for the brand curve below the phone action', async t => {
  const { page } = await openStore(t, { width: 390, height: 844, mobile: true });
  for (const [width, height] of [[320,568], [390,844], [430,932]]) {
    await page.setViewportSize({ width, height });
    for (const path of ['/cart', '/missing']) {
      await page.goto(origin + path);
      await page.evaluate(() => document.fonts.ready);
      const result = await page.locator('#MainContent .section-shell').evaluate(section => {
        const heading = section.querySelector('h1');
        const action = section.querySelector('.buy-button').getBoundingClientRect();
        return {
          lines: Math.round(heading.offsetHeight / parseFloat(getComputedStyle(heading).lineHeight)),
          curve: getComputedStyle(section).backgroundImage,
          gap: document.querySelector('footer').getBoundingClientRect().top - action.bottom,
          buttonBottom: action.bottom, overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      assert.match(result.curve, /hero-slipstream\.svg/);
      assert.ok(result.gap >= width * .22 && result.gap <= width * .27, JSON.stringify(result));
      assert.equal(result.lines, path === '/cart' ? 1 : 2);
      assert.ok(result.buttonBottom < height && !result.overflow);
    }
  }
});

test('phone closing headline and policy links clear the fixed header and purchase bar', async t => {
  const { page } = await openStore(t, { width: 390, height: 844, mobile: true });
  for (const [width, height] of [[390,844], [320,568], [360,640], [375,667], [430,932]]) {
    await page.setViewportSize({ width, height });
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.purchase-actions').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.evaluate(() => scrollTo({ top: document.scrollingElement.scrollHeight, behavior: 'instant' }));
    await page.locator('[data-mobile-purchase]').waitFor({ state: 'visible' });
    const bounds = await page.evaluate(() => {
      const box = s => document.querySelector(s).getBoundingClientRect();
      const bar = box('[data-mobile-purchase]');
      return { heading: box('#contact-heading').top, header: box('.study-header').bottom,
        lastLink: box('.footer-policies a:last-child').bottom, bottom: bar.top };
    });
    assert.ok(bounds.heading >= bounds.header && bounds.lastLink <= bounds.bottom, JSON.stringify({width, bounds}));
  }
});
