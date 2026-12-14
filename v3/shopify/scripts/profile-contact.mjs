// Run against a local jury preview with e.g. node scripts/profile-contact.mjs 4196
// Keep the initial wait in the full result. Only a dozen frames actually move on this page.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const url = new URL('/pages/contact', 'http://127.0.0.1:' + Number(process.argv[2] || 4193));
const dir = 'artifacts/contact-profile';
const chrome = process.env.PLAYWRIGHT_CHROME_PATH
  ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
  : ['win32', 'darwin'].includes(process.platform) ? { channel: 'chrome' } : {};

// Exercise the extra tab and image readback used by screenshot-based reviews.
async function capture(page) {
  const scratch = await page.context().newPage();
  const base = await page.screenshot();
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(400);
    const shot = await page.screenshot();
    await scratch.evaluate(async images => {
      for (const png of images) {
        const img = new Image();
        img.src = 'data:image/png;base64,' + png;
        await img.decode();
        const ctx = new OffscreenCanvas(img.width, img.height).getContext('2d');
        ctx.drawImage(img, 0, 0);
        ctx.getImageData(0, 0, img.width, img.height);
      }
    }, [base, shot].map(buffer => buffer.toString('base64')));
  }
  await scratch.close();
  await page.screenshot();
}

function scrollSample() {
  return new Promise(resolve => {
    const frames = [];
    performance.mark('contact-scroll-start');
    const start = performance.now();
    let last = start;
    function frame(t) {
      frames.push({ y: scrollY, interval: t - last, elapsed: performance.now() - start });
      last = t;
      scrollBy(0, 6);
      if (t - start < 2500) requestAnimationFrame(frame);
      else resolve({ frames, fps: Math.round(frames.length * 1000 / (t - start)) });
    }
    requestAnimationFrame(frame);
  });
}

async function profile(mode) {
  const browser = await chromium.launch({ ...chrome, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 ** 2 / 8, uploadThroughput: 750 * 1024 / 8 });
    assert.equal((await page.goto(url.href)).status(), 200);
    await page.locator('#support-title').waitFor();
    const traceEvents = [];
    cdp.on('Tracing.dataCollected', chunk => traceEvents.push(...chunk.value));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing,gpu,disabled-by-default-gpu.service', transferMode: 'ReportEvents' });
    await page.waitForTimeout(1800);
    if (mode === 'after-capture') await capture(page);
    else await page.waitForTimeout(1200);
    const { frames, fps } = await page.evaluate(scrollSample);
    const done = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
    await cdp.send('Tracing.end');
    await done;
    await writeFile(dir + '/' + mode + '.trace.json.gz', gzipSync(JSON.stringify({ traceEvents })));
    const moving = frames.filter((f, i) => i && f.y !== frames[i - 1].y);
    const parked = frames.filter((f, i) => i && f.y === frames[i - 1].y);
    assert.ok(moving.length && parked.length, 'The sample must include scrolling and the end of the page');
    const worst = sample => Math.round(Math.max(...sample.map(f => f.interval)));
    // Compare work in the browser process with work on the page's main thread.
    const mark = traceEvents.find(e => e.name === 'contact-scroll-start');
    const slowest = frames.reduce((a, b) => a.interval >= b.interval ? a : b);
    const i = frames.indexOf(slowest);
    const begin = mark.ts + (i ? frames[i - 1].elapsed : 0) * 1000;
    const end = mark.ts + slowest.elapsed * 1000;
    const overlapping = traceEvents.filter(e => e.dur && e.ts < end && e.ts + e.dur > begin);
    const overlapMs = events => Math.round(events.reduce((total, e) =>
      total + (Math.min(e.ts + e.dur, end) - Math.max(e.ts, begin)) / 1000, 0));
    return {
      mode, browser: browser.version(), fps, worstFrameMs: worst(frames),
      firstCallbackMs: Math.round(frames[0].elapsed), worstFrameNumber: i + 1,
      browserRasterDuringWorstMs: overlapMs(overlapping.filter(e => e.name === 'BrowserRasterWorker')),
      pageMainDuringWorstMs: overlapMs(overlapping.filter(e => e.name === 'RunTask' && e.pid === mark.pid && e.tid === mark.tid)),
      distancePx: frames.at(-1).y, movingFrames: moving.length, worstMovingMs: worst(moving), worstStationaryMs: worst(parked),
    };
  } finally { await browser.close(); }
}

await mkdir(dir, { recursive: true });
const runs = [await profile('after-capture'), await profile('direct')];
await writeFile(dir + '/summary.json', JSON.stringify({ url, runs }, null, 2) + '\n');
console.table(runs);
