// Capture the campaign as a static share card without storefront controls.
// Run after building, with a local jury preview running on PORT.
import { chromium } from '@playwright/test';

const port = Number(process.env.PORT) || 4193;
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROME_PATH
  ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH }
  : process.platform === 'win32' ? { channel: 'chrome' } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 710 }, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForSelector('[data-local-preview] .hero-opening');
  await page.waitForFunction(() => document.body.classList.contains('has-hero-motion'));
  await page.addStyleTag({ content: `
    html { overflow: hidden; scrollbar-gutter: auto; }
    .has-hero-motion .hero-scene { width: 1200px; height: 630px; }
    .hero-scroll, .hero-bottom, .hero-flavour, .hero-intro, .hero-opening .eyebrow,
    [aria-label="Local preview"] { display: none !important; }
    .has-hero-motion .hero-opening { top: 28%; left: 6%; }
    .has-hero-motion .hero-opening h1 { font-size: 132px; }
    .has-hero-motion .hero-product { left: 77%; }
    .hero-opening .share-logo { position: absolute; left: 0; bottom: calc(100% + 22px); width: 154px; height: auto; }
    .hero-opening .share-name { margin: 34px 0 0; color: #fff; font: 700 21px/1.4 Manrope,sans-serif; text-transform: uppercase; letter-spacing: .07em; }
  ` });
  await page.evaluate(async () => {
    const text = document.querySelector('.hero-opening');
    const logo = document.createElement('img');
    logo.className = 'share-logo';
    logo.src = document.querySelector('.header-brand img').src;
    const product = document.createElement('p');
    product.className = 'share-name';
    product.textContent = 'Belgian Chocolate  /  Whey Protein  /  500 g';
    text.append(logo, product);
    await Promise.all([...document.querySelectorAll('.hero-scene img')].map(img => img.decode()));
    await document.fonts.ready;
  });
  await page.locator('.hero-scene').screenshot({ path: 'assets/trayn-whey-share.jpg', type: 'jpeg', quality: 93 });
} finally {
  await browser.close();
}
