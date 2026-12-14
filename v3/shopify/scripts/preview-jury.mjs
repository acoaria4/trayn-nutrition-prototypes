// Local-only approximation of Shopify's policy and image rendering.
// Refresh fixtures with scripts/preview-policies.mjs before the first run.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

const policyStyle = '<style>.shopify-policy__container{max-width:65ch;margin-inline:auto;padding-inline:20px}.shopify-policy__title{text-align:center}</style>';
// Stay inside the page margin, clear of the mobile purchase bar and skip link.
const notice = '<aside aria-label="Local preview" style="position:fixed;top:50%;left:0;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;z-index:1000;padding:6px 2px;pointer-events:none;color:#eee;background:#171717ed;font:11px/1.2 system-ui">Local preview · Checkout disabled</aside>';

export async function createJuryPreview(product) {
  // Resolve the optional image codec only for this mode. The stock preview and
  // production build have no dependency on it or on the policy snapshots.
  const sharp = createRequire(import.meta.url)('sharp');
  const policies = JSON.parse(await readFile('preview/policies.json', 'utf8'));
  const policyByUrl = new Map(policies.map(policy => [policy.url, policy]));
  const routes = new Map([
    ['/', 'index'], [product.url, 'product'], ['/collections/trayn-whey-collection', 'collection'],
    ['/collections/all', 'collection'], ['/pages/contact', 'page'], ['/cart', 'cart'],
    ...policies.map(({url}) => [url, 'policy']),
  ]);
  const images = new Map();
  for (const { preview_image: {src} } of product.media) {
    const path = 'assets/' + basename(src);
    const { width, height } = await sharp(path).metadata();
    images.set(src, { path, width, height, variants: new Map() });
  }

  return {
    pageFor: pathname => routes.get(pathname) || '404',
    sitemap(origin) {
      // This fixture has one collection and a duplicate /all route. The
      // online store's sitemap is generated independently by Shopify.
      const urls = [...routes.keys()].filter(path => path !== '/cart' && path !== '/collections/all');
      return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map(path => `<url><loc>${origin}${path}</loc></url>`).join('\n') + '\n</urlset>';
    },
    apply(globals) {
      globals.cart.taxes_included = true;
      globals.shop.policies = policies;
      for (const policy of policies) globals.shop[basename(policy.url).replaceAll('-', '_')] = policy;
      for (const media of globals.product.media) {
        const {width, height} = images.get(media.preview_image.src);
        Object.assign(media.preview_image, { width, height, aspect_ratio: width / height });
      }
    },
    // Model Shopify's native collection and policy routes without creating
    // Liquid sections or metadata for these fixtures in the deployable theme.
    preparePage(globals, pathname) {
      globals.content_for_header = '';
      globals.canonical_url = new URL(pathname, globals.shop.url).href;
      const policy = policyByUrl.get(pathname);
      if (policy) {
        globals.page_title = policy.title;
        globals.content_for_header = policyStyle;
        return `<div class="shopify-policy__container"><div class="shopify-policy__title"><h1>${policy.title}</h1></div><div class="shopify-policy__body"><div class="rte">${policy.body}</div></div></div>`;
      }
      if (pathname === '/cart') globals.page_title = 'Your Shopping Cart';
      if (pathname.startsWith('/collections/')) {
        const whey = globals.collections['trayn-whey-collection'];
        globals.collection = pathname === '/collections/all' ? {...whey, handle: 'all', url: pathname, title: 'Products'} : whey;
        globals.page_title = globals.collection.title;
      }
      return null;
    },
    decorate(html) {
      return html.replace('</body>', notice + '</body>');
    },
    imageAttributes(src, widths) {
      const url = new URL(src, 'http://127.0.0.1');
      const image = images.get(url.pathname);
      if (!image) return {};
      const width = Math.min(image.width, Number(url.searchParams.get('width')) || image.width);
      const height = Math.round(width * image.height / image.width);
      const candidates = String(widths || width).split(',').map(Number).filter(w => w > 0 && w <= width);
      const srcset = candidates.map(w => `${url.pathname}?width=${w} ${w}w`).join(', ');
      return { width, height, srcset: srcset || `${url.pathname}?width=${width} ${width}w` };
    },
    // Resize only the three approved product images. Keep originals and
    // full-resolution links intact, and cap the per-image memory cache.
    async variant(url) {
      const image = images.get(url.pathname);
      const width = Number(url.searchParams.get('width'));
      if (!image || !Number.isInteger(width) || width < 1 || width >= image.width) return null;
      if (!image.variants.has(width)) {
        if (image.variants.size >= 24) image.variants.delete(image.variants.keys().next().value);
        image.variants.set(width, sharp(image.path).resize({width}).webp({quality: 88}).toBuffer());
      }
      return image.variants.get(width);
    },
  };
}
