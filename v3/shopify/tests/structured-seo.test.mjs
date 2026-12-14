import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer } from '../scripts/preview.mjs';

const origin = 'https://theme.test';
function setup() {
  const renderer = createRenderer({ retailContent: true });
  renderer.globals.shop.url = origin;
  return renderer;
}

function graph(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => {
      const data = JSON.parse(json);
      return data['@graph'] || [data];
    });
}

function unique(nodes, type) {
  const matches = nodes.filter(n => n['@type'] === type);
  assert.equal(matches.length, 1, type);
  return matches[0];
}

test('product breadcrumbs use the actual parent and keep the final canonical URL', async () => {
  const r = setup();
  const { product, routes, request } = r.globals;
  routes.root_url = '/en/';
  request.locale.iso_code = 'en-IN';
  const unrelated = { handle: 'different', url: '/en/collections/different' };
  const whey = { handle: 'trayn-whey-collection', url: '/en/collections/trayn-whey-collection' };
  for (const [collections, parent] of [
    [[unrelated, whey], whey.url],
    [[unrelated], routes.all_products_collection_url],
    [[], routes.all_products_collection_url],
  ]) {
    product.collections = collections;
    const nodes = graph(await r.renderPage('product'));
    const page = unique(nodes, 'ItemPage');
    const trail = unique(nodes, 'BreadcrumbList');
    assert.equal(page.isPartOf['@id'], unique(nodes, 'WebSite')['@id']);
    assert.equal(page.breadcrumb['@id'], trail['@id']);
    assert.equal(page.inLanguage, 'en-IN');
    assert.deepEqual(trail.itemListElement.map(e => [e.position, e.name, e.item]), [
      [1, 'Home', origin + '/en/'],
      [2, 'Shop all', origin + parent],
      [3, product.title, origin + product.url],
    ]);
  }
});

test('a collection alias and its breadcrumb use the canonical page identity', async () => {
  const r = setup();
  r.globals.request.page_type = 'collection';
  r.globals.canonical_url = origin + '/collections/all';
  const canonical = origin + '/collections/trayn-whey-collection';
  const nodes = graph((await Promise.all(['seo-identity', 'seo-breadcrumbs'].map(name =>
    r.engine.renderFile('snippets/' + name + '.liquid', { seo_canonical: canonical })
  ))).join(''));
  const page = unique(nodes, 'CollectionPage');
  const trail = unique(nodes, 'BreadcrumbList');
  assert.equal(page.url, canonical);
  assert.equal(page['@id'], canonical + '#webpage');
  assert.equal(page.breadcrumb['@id'], trail['@id']);
  assert.equal(trail.itemListElement[1].item, canonical);
  assert.equal(trail.itemListElement[1].name, r.globals.collection.title);
});

test('contact points to the store organization and omits absent or unverified details', async () => {
  const r = setup();
  r.globals.shop.email = '';
  const nodes = graph(await r.renderPage('page'));
  const org = unique(nodes, 'Organization');
  assert.equal(unique(nodes, 'WebSite').publisher['@id'], org['@id']);
  assert.equal(unique(nodes, 'ContactPage').about['@id'], org['@id']);
  for (const key of ['email', 'address', 'telephone', 'aggregateRating']) assert.equal(org[key], undefined);
  r.globals.page.handle = 'other';
  assert.ok(!graph(await r.renderPage('page')).some(n => n['@type'] === 'ContactPage'));
});

test('price extensions resolve to the native offer and skip variants absent from its graph', async () => {
  const r = setup();
  const p = r.globals.product;
  const primary = p.variants[0];
  // This fixture serializer only emits an offer for the selected variant.
  p.variants.push({ ...primary, id: 910, url: p.url + '?variant=910' });
  const nodes = graph(await r.renderPage('product'));
  const offer = unique(nodes, 'Product').offers;
  assert.equal(offer.url, origin + primary.url);
  const extensions = nodes.filter(n => n.priceSpecification);
  assert.equal(extensions.length, 1);
  assert.equal(new URL(extensions[0]['@id'], origin).href, offer.url + '#offer');
  assert.equal(extensions[0]['@id'], offer['@id']);
});

test('JSON slash escaping preserves the connection to the native offer', async () => {
  const r = setup();
  const id = r.globals.product.variants[0].url + '#offer';
  r.engine.registerFilter('structured_data', () =>
    JSON.stringify({ '@type': 'Product', offers: { '@type': 'Offer', '@id': id } }).replaceAll('/', '\\/')
  );
  const nodes = graph(await r.renderPage('product'));
  assert.equal(nodes.find(n => n.priceSpecification)?.['@id'], id);
});
