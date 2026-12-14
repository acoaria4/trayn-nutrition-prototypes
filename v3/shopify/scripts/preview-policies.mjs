// Explicit, read-only refresh of public policy copy. The preview itself stays offline.
// Run from v3/shopify with node --use-system-ca scripts/preview-policies.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const origin = 'https://traynnutrition.com';
const slugs = ['privacy-policy', 'refund-policy', 'contact-information', 'terms-of-service', 'shipping-policy'];
const policies = [];
for (const slug of slugs) {
  const url = '/policies/' + slug;
  const response = await fetch(origin + url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  const html = await response.text();
  const title = html.match(/<h1>([^<]+)<\/h1>/)?.[1];
  const body = html.match(/<div class="shopify-policy__body">\s*<div class="rte">([\s\S]+?)<\/div>\s*<\/div>\s*<\/div>\s*<\/main>/)?.[1]
    .trim().replaceAll('href="' + origin + '/policies/', 'href="/policies/');
  // Refuse changed markup rather than saving scripts, forms or tracking code.
  const allowedTag = /^<\/?(?:p|div|h2|strong|ul|li)>$|^<\/a>$|^<a href="(?:\/policies\/[\w-]+|https:\/\/(?:privacy|www)\.shopify\.com\/[\w/-]+)"(?: target="_blank" rel="noopener")?>$/;
  if (!title || !body || body.match(/<[^>]*>/g)?.some(tag => !allowedTag.test(tag))) {
    throw new Error('Check the public policy markup for ' + url);
  }
  policies.push({ url, title, body });
}
await mkdir('preview', { recursive: true });
await writeFile('preview/policies.json', JSON.stringify(policies, null, 2) + '\n');
console.log(`Saved ${policies.length} public policy snapshots in preview/policies.json.`);
