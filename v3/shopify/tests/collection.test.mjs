import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderer } from '../scripts/preview.mjs';

test('single product links the native pack, facts and current sale to the product page', async () => {
  const renderer = createRenderer({ available: true, retailContent: true });
  const { product } = renderer.globals;
  const html = await renderer.renderPage('collection');
  assert.match(html, /class="collection-sheet collection-single"/);
  const link = html.match(/<a class="collection-link"[^>]*>[\s\S]*?<\/a>/)?.[0];
  assert.ok(link?.includes(`href="${product.url}"`));
  assert.match(link, /<img [^>]*loading="eager"[^>]*fetchpriority="high"/);
  assert.match(link, /500 g[\s\S]*15 servings/);
  assert.match(link, /about 33 g.*23 g of protein on a dry basis.*0 g of added sugar/);
  assert.match(link, /<s>₹2,999<\/s>[\s\S]*data-payable-amount>₹2,499/);
  assert.match(link, /View product/);
  assert.doesNotMatch(link, /Sold Out/);
});

test('other products, unavailable stock, multiple prices and empty collections retain their own states', async () => {
  const renderer = createRenderer();
  const { collection, product } = renderer.globals;
  product.handle = 'another-product';
  const fallback = await renderer.renderPage('collection');
  assert.match(fallback, /class="collection-fallback"/);
  assert.match(fallback, /class="collection-sold-out">Sold Out/);
  assert.doesNotMatch(fallback, /class="collection-spec"/);
  assert.doesNotMatch(fallback, /class="collection-summary"/);

  product.price_varies = true;
  product.price_min = 123400;
  collection.products.push({ ...product, price_varies: false, compare_at_price_varies: true, price: 200000 });
  collection.products_count = 2;
  const grid = await renderer.renderPage('collection');
  assert.doesNotMatch(grid, /collection-single/);
  assert.doesNotMatch(grid, /class="collection-summary"/);
  assert.equal(grid.match(/class="collection-link"/g)?.length, 2);
  assert.match(grid, /From\s+₹1,234/);
  assert.match(grid, /₹2,000/);
  assert.doesNotMatch(grid, /<s>₹2,999<\/s>/);

  collection.products = [];
  collection.products_count = 0;
  const empty = await renderer.renderPage('collection');
  assert.match(empty, /No products to display\./);
  assert.doesNotMatch(empty, /class="collection-link"/);
});
