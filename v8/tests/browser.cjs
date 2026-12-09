const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const { chromium } = require(
  process.env.V8_PLAYWRIGHT_MODULE ||
    require.resolve('playwright', {
      paths: [__dirname, path.join(root, 'v1')],
    }),
);
const base = new URL(
  process.env.V8_BASE_URL || process.argv[2] || 'http://127.0.0.1:4188/',
);
const output = path.resolve(
  process.env.V8_REVIEW_OUTPUT || path.join(root, 'output/v8-browser-review'),
);
const shopURL = 'https://traynnutrition.com/products/trayn-whey-rich-chocolate';
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844, touch: true },
  { name: 'tablet', width: 768, height: 1024, touch: true },
];

function launchOptions() {
  if (process.env.V8_BROWSER_EXECUTABLE)
    return { executablePath: process.env.V8_BROWSER_EXECUTABLE };
  if (process.env.V8_BROWSER_CHANNEL)
    return { channel: process.env.V8_BROWSER_CHANNEL };
  return fs.existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' };
}

async function checkPage(page) {
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    'horizontal overflow',
  );
  const images = await page.locator('img').evaluateAll(async (elements) => {
    return Promise.all(
      elements.map(async (element) => {
        const image = new Image();
        image.src = element.currentSrc || element.src;
        await image.decode();
        return { url: image.src, width: image.naturalWidth };
      }),
    );
  });
  assert(images.length > 0, 'missing product imagery');
  for (const image of images) {
    assert.equal(
      new URL(image.url).origin,
      base.origin,
      'product image should be local',
    );
    assert(image.width > 0, image.url);
  }
}

async function screenshot(page, name) {
  await page.screenshot({
    path: path.join(output, `${name}.jpg`),
    type: 'jpeg',
    quality: 85,
  });
}

// Compare the actual product pixels with a frame in which only the pouch is hidden.
// Bounds and opacity alone cannot catch an opaque foreground image covering it.
async function measurePixels(page, bounds, name) {
  const frame = await page.screenshot({ type: 'png' });
  const background = await page.screenshot({
    type: 'png',
    style: '.stage-pack { opacity: 0 !important; }',
  });
  const result = await page.evaluate(
    async ({ frames, bounds }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 90;
      canvas.height = 110;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const pixels = [];
      const x = Math.max(0, bounds.x);
      const y = Math.max(0, bounds.y);
      const w = Math.min(innerWidth, bounds.x + bounds.width) - x;
      const h = Math.min(innerHeight, bounds.y + bounds.height) - y;
      if (w <= 0 || h <= 0) return { paintedFraction: 0, deepRedFraction: 0 };
      let deepRed = 0;
      for (const frame of frames) {
        const image = new Image();
        image.src = 'data:image/png;base64,' + frame;
        await image.decode();
        if (!pixels.length) {
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          const scene = ctx.getImageData(
            0,
            0,
            canvas.width,
            canvas.height,
          ).data;
          for (let i = 0; i < scene.length; i += 4) {
            const r = scene[i],
              g = scene[i + 1],
              b = scene[i + 2];
            if (r > 50 && Math.max(g, b) < r * 0.33 && Math.abs(g - b) < 17)
              deepRed++;
          }
        }
        ctx.drawImage(image, x, y, w, h, 0, 0, canvas.width, canvas.height);
        pixels.push(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
      }
      let changed = 0;
      for (let i = 0; i < pixels[0].length; i += 4) {
        const a = pixels[0],
          b = pixels[1];
        const difference =
          Math.abs(a[i] - b[i]) +
          Math.abs(a[i + 1] - b[i + 1]) +
          Math.abs(a[i + 2] - b[i + 2]);
        if (difference > 45) changed++;
      }
      const total = canvas.width * canvas.height;
      return {
        paintedFraction: changed / total,
        deepRedFraction: deepRed / total,
      };
    },
    {
      frames: [frame, background].map((data) => data.toString('base64')),
      bounds,
    },
  );
  fs.writeFileSync(path.join(output, name + '.png'), frame);
  return result;
}

async function pose(page, name) {
  const result = await page.evaluate(() => {
    const pack = document.querySelector('.stage-pack');
    const bounds = pack.getBoundingClientRect();
    const renderer = pack.querySelector('canvas');
    const title = document.querySelector('#hero-title');
    const titleBounds = (
      title.firstElementChild || title
    ).getBoundingClientRect();
    const visibleWidth = Math.max(
      0,
      Math.min(innerWidth, bounds.right) - Math.max(0, bounds.left),
    );
    const visibleHeight = Math.max(
      0,
      Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top),
    );
    let titleOpacity = 1;
    for (let el = title; el; el = el.parentElement) {
      titleOpacity *= Number(getComputedStyle(el).opacity);
    }
    return {
      scroll: scrollY,
      screens: scrollY / innerHeight,
      bounds: bounds.toJSON(),
      visibleFraction:
        (visibleWidth * visibleHeight) /
        Math.max(1, bounds.width * bounds.height),
      packOpacity: Number(getComputedStyle(pack).opacity),
      packTransform: getComputedStyle(pack).transform,
      meshReady:
        renderer?.dataset.ready === 'true' &&
        getComputedStyle(renderer).visibility === 'visible',
      titleVisible:
        titleOpacity > 0.25 &&
        titleBounds.bottom > 0 &&
        titleBounds.top < innerHeight,
      lightField: getComputedStyle(document.querySelector('.stage-flavour'))
        .backgroundImage,
    };
  });
  return { ...result, ...(await measurePixels(page, result.bounds, name)) };
}

async function checkBrand(page) {
  const original = fs.readFileSync(
    path.join(root, 'docs/trayn-launch-plan/assets/TRAYN-logo.webp'),
  );
  const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
  for (const region of ['header', 'footer']) {
    const logo = page.locator(region + ' img[src*="logo"]').first();
    assert(await logo.count(), 'Missing TRAYN Nutrition logo in ' + region);
    const rendered = await logo.evaluate((img) => ({
      src: img.currentSrc,
      width: img.naturalWidth,
      height: img.naturalHeight,
      filter: getComputedStyle(img).filter,
    }));
    assert.equal(rendered.width, 740);
    assert.equal(rendered.height, 440);
    assert.equal(
      rendered.filter,
      'none',
      'The complete brand artwork retains its original colours',
    );
    const response = await page.request.get(rendered.src);
    assert.equal(
      digest(await response.body()),
      digest(original),
      'Logo does not match the approved original',
    );
  }
}

// CDP touch events exercise Chromium's compositor scroll path on the emulated phone/tablet.
async function gesture(page, cdp, delta) {
  const { width, height } = page.viewportSize();
  if (!cdp) {
    await page.mouse.move(width * 0.46, height * 0.55);
    await page.mouse.wheel(0, delta);
  } else {
    const travel = Math.min(Math.abs(delta), height * 0.54);
    const start = height * (delta > 0 ? 0.78 : 0.22);
    const point = (y) => [{ x: Math.round(width * 0.46), y: Math.round(y) }];
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: point(start),
    });
    for (let step = 1; step <= 8; step++) {
      const y = start - (Math.sign(delta) * travel * step) / 8;
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: point(y),
      });
      await page.waitForTimeout(20);
    }
    // Hold the finger at its destination briefly to avoid a momentum fling after lift.
    await page.waitForTimeout(150);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  }
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        let previous = scrollY;
        let stable = 0;
        function sample() {
          stable = Math.abs(scrollY - previous) < 0.5 ? stable + 1 : 0;
          previous = scrollY;
          if (stable >= 4) resolve(true);
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }),
  );
}

async function scrollToPosition(page, cdp, target) {
  const tolerance = cdp ? 24 : 3;
  for (let i = 0; i < 20; i++) {
    const y = await page.evaluate(() => scrollY);
    if (Math.abs(target - y) <= tolerance && (target !== 0 || y < 2)) return;
    await gesture(page, cdp, target === 0 ? -(y + 100) : target - y);
  }
  throw new Error('Scroll input could not reach ' + target);
}

async function checkStory(page, config) {
  const { height } = config;
  const geometry = await page.evaluate(() => ({
    flavourTop:
      document.querySelector('#flavour').getBoundingClientRect().top + scrollY,
    scoopTop:
      document.querySelector('#scoop').getBoundingClientRect().top + scrollY,
    lastHeld:
      document.querySelector('#product').getBoundingClientRect().bottom +
      scrollY -
      document.querySelector('.studio-stage').getBoundingClientRect().height -
      12,
  }));
  assert(
    geometry.lastHeld > 2.5 * height,
    'The pouch stage must continue through the reading beat',
  );
  const samples = [0, 0.6, 1, 1.5, 2.5].map((screens) =>
    Math.round(screens * height),
  );
  samples.push(
    Math.round(geometry.flavourTop),
    Math.round(geometry.scoopTop),
    Math.round(geometry.lastHeld),
  );
  const positions = [...new Set(samples)]
    .filter((y) => y >= 0 && y <= Math.ceil(geometry.lastHeld))
    .sort((a, b) => a - b);
  const original = await page.locator('.stage-pack').elementHandle();
  const cdp = config.touch ? await page.context().newCDPSession(page) : null;
  const poses = [];
  try {
    for (const y of positions) {
      await scrollToPosition(page, cdp, y);
      const sample = await pose(page, config.name + '-' + y);
      poses.push(sample);
      assert(
        await original.evaluate(
          (node) => node === document.querySelector('.stage-pack'),
        ),
        'The product instance was replaced',
      );
      assert(
        sample.packOpacity >= 0.9 && sample.visibleFraction > 0.63,
        config.name +
          ' lost the physical pouch at ' +
          sample.screens.toFixed(2) +
          ' screens',
      );
      assert(
        sample.paintedFraction > 0.21,
        config.name + ' covered the pouch at ' + y + ' px',
      );
      assert.doesNotMatch(
        sample.lightField,
        /url\(/i,
        'The opening light must not be an ingredient photograph',
      );
    }
    const initial = poses[0];
    assert(
      initial.deepRedFraction > 0.28,
      'Deep red must be a substantial part of the opening studio',
    );
    const reading = poses.find((sample) => sample.screens > 1.35);
    assert(
      initial.titleVisible && !reading.titleVisible,
      'Opening copy should recede while the pack stays visible',
    );
    assert(
      poses.some((sample) => {
        const a = initial.bounds,
          b = sample.bounds;
        return (
          Math.hypot(b.x - a.x, b.y - a.y) > height * 0.08 ||
          Math.abs(b.width / a.width - 1) > 0.2
        );
      }),
      'The scroll did not carry the pouch to a different camera position',
    );
    await scrollToPosition(page, cdp, 0);
    const returned = await pose(page, config.name + '-returned');
    assert(
      returned.scroll < 2,
      'The reverse gesture did not return to the opening',
    );
    assert(
      Math.abs(initial.bounds.width - returned.bounds.width) < 3 &&
        Math.abs(initial.bounds.left - returned.bounds.left) < 3,
      'The pouch failed to return to its opening pose',
    );
    return { geometry, poses, returned };
  } finally {
    await original.dispose();
    if (cdp) await cdp.detach();
  }
}

async function checkControls(page, config) {
  const toggle = page.locator('#motion-toggle');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('html.motion-active').count(), 0);
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  await page.waitForSelector('html.motion-active', { state: 'attached' });

  if (config.name === 'phone') {
    const menu = page.locator('#mobile-nav');
    await menu.locator('summary').tap();
    assert.equal(await menu.getAttribute('open'), '');
    const target = menu.locator('a[href^="#"]').first();
    const hash = await target.getAttribute('href');
    await target.tap();
    await page.waitForFunction((expected) => location.hash === expected, hash);
    assert.equal(
      await menu.getAttribute('open'),
      null,
      'phone navigation should close after selection',
    );
  }
  const liquidButtons = page.locator('button[data-liquid]');
  assert.equal(await liquidButtons.count(), 2);
  for (const value of ['milk', 'water']) {
    const choice = page.locator(`button[data-liquid="${value}"]`);
    await choice.click();
    assert.equal(await choice.getAttribute('aria-pressed'), 'true');
    assert.equal(
      await page.locator('button[data-liquid][aria-pressed="true"]').count(),
      1,
    );
    const directions = await page.locator('.mix-directions').innerText();
    assert.match(directions, new RegExp(value, 'i'));
    assert.match(directions, /200\s*ml/i);
    assert.match(directions, /33\s*g/i);
  }
  assert(
    (await page.locator(`a[href="${shopURL}"]`).count()) > 0,
    'retail destination missing',
  );
  const label = page.locator('main a[href*="label.html"]').first();
  await label.click();
  await page.waitForURL((url) => url.pathname.endsWith('/label.html'));
  assert(
    (await page.getByRole('table').count()) >= 4,
    'printed label tables missing',
  );
  assert((await page.locator(`a[href="${shopURL}"]`).count()) > 0);
  await checkPage(page);
  await page.locator('a[href$="#product"]').first().click();
  await page.waitForSelector('#product');
}

async function run(browser, config, reducedMotion = false) {
  const context = await browser.newContext({
    viewport: { width: config.width, height: config.height },
    deviceScaleFactor: 1,
    hasTouch: Boolean(config.touch),
    isMobile: Boolean(config.touch),
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('response', (response) => {
    if (
      new URL(response.url()).origin === base.origin &&
      response.status() >= 400
    )
      errors.push(`${response.status()} ${response.url()}`);
  });
  try {
    await page.goto(base.href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await checkPage(page);
    await checkBrand(page);
    if (reducedMotion) {
      assert.equal(await page.locator('html.motion-active').count(), 0);
      await screenshot(page, `${config.name}-reduced`);
      for (const id of ['flavour', 'product']) {
        const target = page.locator(`#${id}`);
        await target.scrollIntoViewIfNeeded();
        assert(
          await target.isVisible(),
          `reduced-motion chapter ${id} unavailable`,
        );
      }
    } else {
      await page.waitForSelector('html.motion-active', { state: 'attached' });
      const webGL = await page.evaluate(() => {
        const context = document.createElement('canvas').getContext('webgl');
        context?.getExtension('WEBGL_lose_context')?.loseContext();
        return Boolean(context);
      });
      if (webGL) {
        await page.waitForSelector('.stage-pack canvas[data-ready="true"]', {
          state: 'attached',
        });
      }
      await screenshot(page, `${config.name}-opening`);
      const samples = await checkStory(page, config);
      fs.writeFileSync(
        path.join(output, `${config.name}-poses.json`),
        JSON.stringify(samples, null, 2),
      );
      await checkControls(page, config);
    }
    assert.deepEqual(errors, [], 'browser / local resource errors');
    console.log(
      `${config.name} ${config.width}×${config.height} ${reducedMotion ? 'reduced' : 'standard'} passed`,
    );
  } finally {
    await context.close();
  }
}

async function checkWithoutWebGL(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        if (type.includes('webgl')) return null;
        return original.call(this, type, ...options);
      };
    });
    await page.goto(base.href, { waitUntil: 'load' });
    await page.locator('#flavour').evaluate((el) =>
      window.scrollTo({
        top: el.getBoundingClientRect().top + scrollY,
        behavior: 'instant',
      }),
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const fallback = await pose(page, 'phone-webgl-unavailable');
    assert(
      !fallback.meshReady && fallback.paintedFraction > 0.21,
      'The photographic fallback should carry the pouch through the flavour scene',
    );
    console.log('Phone product motion without WebGL passed');
  } finally {
    await page.close();
  }
}

async function checkWithoutScript(browser) {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  try {
    await page.goto(base.href);
    assert(
      await page.locator('.static-pack img').isVisible(),
      'static pack fallback must be visible',
    );
    const directions = await page.locator('.mix-directions').innerText();
    assert.match(directions, /water or milk/i);
    await page.locator('.hero-scene a[href="#flavour"]').click();
    assert.equal(new URL(page.url()).hash, '#flavour');
    await page.locator('#flavour a[href*="label.html"]').click();
    assert(await page.locator('#ingredients').isVisible());
    console.log('Phone static fallback and ingredient navigation passed');
  } finally {
    await page.close();
  }
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    ...launchOptions(),
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    for (const config of viewports) await run(browser, config);
    await run(browser, viewports[1], true);
    await checkWithoutWebGL(browser);
    await checkWithoutScript(browser);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
