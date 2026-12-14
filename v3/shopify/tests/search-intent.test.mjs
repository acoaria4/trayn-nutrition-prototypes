import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer } from '../scripts/preview.mjs';

const origin = 'https://theme.test';
function renderer(options) {
  const site = createRenderer(options);
  site.globals.shop.url = origin;
  return site;
}

function metadata(html) {
  const fields = Object.fromEntries(
    [...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)].map(([, key, value]) => [key, value]),
  );
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  assert.equal(canonical.length, 1);
  assert.equal(fields['og:url'], canonical[0][1]);
  assert.ok(title && fields.description);
  for (const network of ['og', 'twitter']) {
    assert.equal(fields[network + ':title'], title);
    assert.equal(fields[network + ':description'], fields.description);
  }
  return { title, description: fields.description, canonical: canonical[0][1] };
}

test('home, collection and support have distinct search intent and the product retains approved SEO', async () => {
  const site = renderer({ retailContent: true });
  const home = metadata(await site.renderPage('index'));
  const shop = metadata(await site.renderPage('collection'));
  const contact = metadata(await site.renderPage('page'));
  const product = metadata(await site.renderPage('product'));
  assert.match(home.title, /whey protein/i);
  assert.match(shop.title, /shop.*whey protein/i);
  assert.match(shop.description, /Belgian Chocolate.*500 g.*15 servings/i);
  assert.match(contact.title, /contact.*support/i);
  assert.match(contact.description, /order number/i);
  assert.equal(product.title, site.globals.product.seo.title + ' — TRAYN Nutrition');
  assert.equal(product.description, site.globals.product.seo.description);
  for (const key of ['title', 'description']) {
    assert.equal(new Set([home, shop, contact, product].map(page => page[key])).size, 4);
  }
});

test('merchant titles are branded once regardless of case and supplied descriptions take priority', async () => {
  const { engine, globals } = renderer();
  const description = 'The merchant chose this search description. '.repeat(4).trim();
  for (const type of ['index', 'product', 'collection', 'page']) {
    globals.request.page_type = type;
    const page = metadata(await engine.renderFile('snippets/seo-meta.liquid', {
      page_title: 'Orders &amp; support | TRAYN NUTRITION',
      page_description: description,
    }));
    assert.match(page.title, /^Orders &amp; support \| TRAYN Nutrition$/i);
    assert.equal(page.description, description);
  }
  globals.settings.home_seo_title = 'Custom TRAYN Nutrition campaign';
  assert.equal(metadata(await engine.renderFile('snippets/seo-meta.liquid', {
    request: { page_type: 'index' }, page_title: 'Store title',
  })).title, globals.settings.home_seo_title);
});

test('paragraphs, breaks and encoded ampersands stay readable in search and share descriptions', async () => {
  const site = renderer();
  site.globals.product.description = '<p>Whey &amp; cocoa.</p><p>Mix & serve.<br>Check the label.</p>';
  assert.equal(metadata(await site.renderPage('product')).description, 'Whey &amp; cocoa. Mix &amp; serve. Check the label.');
  site.globals.page_description = 'Orders &amp; returns.\nContact us.';
  assert.equal(metadata(await site.renderPage('page')).description, 'Orders &amp; returns. Contact us.');
});

test('other assortments and merchant content do not inherit single-pack defaults', async () => {
  const site = renderer();
  const collection = site.globals.collection;
  collection.products[0].handle = 'another-product';
  assert.doesNotMatch(metadata(await site.renderPage('collection')).description, /Belgian Chocolate|500 g|15 servings/);
  collection.products[0].handle = 'trayn-whey-rich-chocolate';
  collection.description = '<p>Our current assortment.</p><p>Seasonal selection.</p>';
  assert.equal(metadata(await site.renderPage('collection')).description, 'Our current assortment. Seasonal selection.');
  site.globals.page.content = '<p>Our merchant supplied support information.</p>';
  assert.equal(metadata(await site.renderPage('page')).description, 'Our merchant supplied support information.');
});

function catalog() {
  const site = renderer();
  const g = site.globals;
  const named = g.collections['trayn-whey-collection'];
  const path = g.routes.all_products_collection_url;
  const all = { ...structuredClone(named), title: 'Products', handle: 'all', url: path, filters: [] };
  Object.assign(g, { collection: all, page_title: all.title, canonical_url: origin + path });
  Object.assign(g.request, { page_type: 'collection', path });
  return { site, g, all, named };
}

test('an identical automatic catalog and its Open Graph URL resolve to the named whey collection', async () => {
  const { site, all, named } = catalog();
  all.filters = [{ active_values: [] }, { min_value: { value: null }, max_value: { value: null } }];
  const page = metadata(await site.renderPage('collection'));
  assert.equal(page.canonical, origin + named.url);
  assert.doesNotMatch(await site.renderPage('collection'), /name="robots" content="noindex/);
});

test('distinct catalogs, filtered results and merchant overrides preserve the platform canonical', async () => {
  const cases = {
    pagination: ({ g }) => { g.current_page = 2; g.canonical_url += '?page=2'; },
    tag: ({ g }) => { g.current_tags = ['chocolate']; },
    filter: ({ all }) => { all.filters = [{ active_values: ['available'] }]; },
    minimum: ({ all }) => { all.filters = [{ min_value: { value: 0 } }]; },
    maximum: ({ all }) => { all.filters = [{ max_value: { value: 4000 } }]; },
    'different route': ({ g }) => { g.request.path = '/collections/another'; },
    'custom handle': ({ all }) => { all.handle = 'another'; },
    'different product': ({ all }) => { all.products[0].id++; },
    'different pack': ({ all, named }) => { all.products[0].handle = named.products[0].handle = 'another'; },
    'missing identity': ({ all, named }) => { delete all.products[0].id; delete named.products[0].id; },
    'missing destination': ({ g }) => { g.collections = {}; },
    'larger catalog': ({ all }) => { all.all_products_count = 2; },
    'larger destination': ({ named }) => { named.products_count = named.all_products_count = 2; },
    'merchant image': ({ all }) => { all.image = { src: '/cover.jpg' }; },
    'merchant copy': ({ all }) => { all.description = 'Selected products'; },
    'merchant SEO': ({ g }) => { g.page_description = 'Store catalog'; },
    'custom title': ({ g }) => { g.page_title = 'Shop everything'; },
  };
  for (const [name, alter] of Object.entries(cases)) {
    const fixture = catalog();
    alter(fixture);
    const url = await fixture.site.engine.renderFile('snippets/seo-canonical.liquid');
    assert.equal(url.trim(), fixture.g.canonical_url, name);
  }
});
