import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderer } from '../scripts/preview.mjs';

const marker = '<!-- TRAYN product details -->';
const summary = html => html.match(/<div class="purchase-description rte">([\s\S]*?)<\/div>/)?.[1].trim();
const paragraphs = description => description.split(marker)[0].trim().split(/\r?\n/);

test('the homepage keeps one chocolate scene, respecting merchant artwork and product-page media', async () => {
  const renderer = createRenderer({ retailContent: true });
  const home = await renderer.renderPage('index');
  assert.equal(home.match(/<img[^>]+src="[^"]*flavour-flow/g)?.length, 1);
  assert.match(home, /class="purchase-pack-image"[^>]+front-retail/);
  const custom = await renderer.engine.renderFile('snippets/purchase-panel.liquid', {
    purchase_product: renderer.globals.product, is_main: false, section_id: 'featured',
    purchase_image: { src: '/assets/merchant-cover.jpg' },
  });
  assert.match(custom, /merchant-cover\.jpg/);
  assert.doesNotMatch(custom, /purchase-section--pack|purchase-pack-image/);
  assert.match(await renderer.renderPage('product'), /class="retail-gallery"/);
  assert.match(await createRenderer().renderPage('product'), /class="purchase-flavour-image"/);
});

test('the Belgian Chocolate product leads with exact serving facts, cocoa and mixing details, preserving native SEO copy', async () => {
  const renderer = createRenderer({ retailContent: true });
  const { product } = renderer.globals;
  const original = product.description;
  const [, , facts] = paragraphs(original);
  assert.match(facts, /33 g serving.*23 g protein \(dry basis\).*0 g added sugar.*500 g pack contains 15 servings/);
  for (const separator of ['\n', '\r\n', '']) {
    product.description = original.replace(/\r?\n/g, separator);
    const html = await renderer.renderPage('product');
    const copy = summary(html);
    assert.ok(copy.startsWith(facts));
    assert.match(copy.slice(facts.length), /^<p>TRAYN Belgian Chocolate combines whey protein concentrate with alkalized cocoa powder\. Mix a scoop with 200\sml of cold water or milk\.<\/p>$/);
    assert.doesNotMatch(copy, /daily ritual/);
    assert.ok(html.includes(`<meta name="description" content="${product.seo.description}">`));
    assert.equal(product.description, original.replace(/\r?\n/g, separator));
  }
});

test('custom introductions, revised label copy and additional merchant paragraphs retain their order', async () => {
  const renderer = createRenderer({ retailContent: true });
  const { product } = renderer.globals;
  const [, intro, facts] = paragraphs(product.description);
  for (const markup of [
    '<p>Our new introduction.</p>' + facts,
    intro + '<p>See the current label.</p>',
    intro + facts + '<p><a href="/pages/contact">Ask us</a></p>',
    facts + intro,
  ]) {
    product.description = markup + marker + '<h2>Details</h2>';
    assert.equal(summary(await renderer.renderPage('product')), markup);
  }
});

test('other products, unmarked descriptions and featured products keep their original presentation', async () => {
  const renderer = createRenderer({ retailContent: true });
  const { product } = renderer.globals;
  const [slogan, intro, facts] = paragraphs(product.description);
  const original = product.description;
  product.description = intro + facts;
  assert.equal(summary(await renderer.renderPage('product')), intro + facts);
  product.description = original;
  const featured = await renderer.engine.renderFile('snippets/purchase-panel.liquid', {
    purchase_product: product, section_id: 'featured', is_main: false, purchase_image: product.featured_image,
  });
  assert.equal(summary(featured).replace(/\r?\n/g, ''), intro + facts);
  product.handle = 'different-product';
  assert.equal(summary(await renderer.renderPage('product')).replace(/\r?\n/g, ''), slogan + intro + facts);
});
