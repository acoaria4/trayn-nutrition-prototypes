import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { labelData } from '../src/label-data.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = path.resolve(projectRoot, '..');
const outputRoot = path.join(projectRoot, 'dist');
const retailRoot = path.join(repositoryRoot, 'v3', 'shopify');
const assetRoot = path.join(retailRoot, 'assets');
const detailMarker = '<!-- PRODUCT_DETAILS -->';
const assets = [
  'belgian-chocolate-wpc-front-retail.webp',
  'belgian-chocolate-wpc-back-manufacturer-blank.webp',
  'belgian-chocolate-wpc-label-manufacturer-blank.webp',
  'belgian-chocolate-flavour-flow-1536.webp',
  'belgian-chocolate-flavour-flow-960.webp',
  'tension-hero-1672.webp',
  'tension-hero-960.webp',
  'tension-detail-1672.webp',
  'tension-detail-960.webp',
  'hero-slipstream.svg',
  'trayn-logo-256.webp',
  'barlow-800.woff2',
  'manrope-variable.woff2',
  'Barlow-Condensed-OFL.txt',
  'Manrope-OFL.txt',
];
const sourceFiles = ['src/main.js', 'src/style.css', 'src/label-data.js'];

const [htmlSource, details, approvedRetail] = await Promise.all([
  readFile(path.join(projectRoot, 'index.html'), 'utf8'),
  readFile(path.join(projectRoot, 'src', 'label-content.html'), 'utf8'),
  readFile(path.join(retailRoot, 'product-content', 'belgian-chocolate', 'description.html'), 'utf8'),
]);

if (htmlSource.split(detailMarker).length !== 2) {
  throw new Error('V4 index.html must contain exactly one PRODUCT_DETAILS marker.');
}
const approvedDetails = approvedRetail.slice(approvedRetail.indexOf('<details ')).trim();
const plainText = (value) => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
if (plainText(details) !== plainText(approvedDetails)) {
  throw new Error('V4 product disclosures differ from the approved retail information.');
}
const tables = (value) => [...value.matchAll(/<table\b[\s\S]*?<\/table>/g)].map((match) => match[0]);
if (JSON.stringify(tables(details)) !== JSON.stringify(tables(approvedDetails))) {
  throw new Error('V4 printed nutrition or amino-acid tables have changed.');
}
for (const [, , per100, perServing] of [...labelData.nutrition, ...labelData.aminoAcids.flatMap((group) => group.rows)]) {
  for (const number of [per100, perServing]) {
    if (!details.includes(`>${number}<`)) throw new Error(`A printed label value is missing: ${number}`);
  }
}

const gallery = JSON.parse(await readFile(path.join(retailRoot, 'product-content', 'belgian-chocolate', 'product.json'), 'utf8'));
for (const item of gallery.media) {
  const original = path.resolve(retailRoot, 'product-content', 'belgian-chocolate', item.source_file);
  const digest = createHash('sha256').update(await readFile(original)).digest('hex');
  if (digest !== item.sha256) throw new Error(`Approved gallery checksum changed: ${path.basename(original)}`);
}

const html = htmlSource.replace(detailMarker, details.trim());
if (/\b(?:lorem ipsum|TODO|placeholder)\b/i.test(html) || /\b(?:href|src)=["']#["']/i.test(html)) {
  throw new Error('V4 contains unfinished placeholder copy or an empty link.');
}
for (const name of assets) await access(path.join(assetRoot, name));
for (const name of sourceFiles) await access(path.join(projectRoot, name));

await mkdir(path.join(outputRoot, 'assets'), { recursive: true });
await mkdir(path.join(outputRoot, 'src'), { recursive: true });
await Promise.all([
  writeFile(path.join(outputRoot, 'index.html'), html),
  ...assets.map((name) => copyFile(path.join(assetRoot, name), path.join(outputRoot, 'assets', name))),
  ...sourceFiles.map((name) => copyFile(path.join(projectRoot, name), path.join(outputRoot, name))),
]);

const expectedOutputs = new Set(['index.html', ...assets.map((name) => `assets/${name}`), ...sourceFiles]);
const outputFiles = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(absolute);
    else outputFiles.push(absolute);
  }
}
await walk(outputRoot);
for (const filename of outputFiles) {
  const relative = path.relative(outputRoot, filename).split(path.sep).join('/');
  if (!expectedOutputs.has(relative)) throw new Error(`Unexpected generated output; inspect before publishing: ${relative}`);
}

let checkedReferences = 0;
for (const filename of outputFiles.filter((name) => /\.(?:html|css|js)$/.test(name))) {
  const text = await readFile(filename, 'utf8');
  const references = [];
  if (filename.endsWith('.html')) {
    for (const match of text.matchAll(/\b(href|src|poster)\s*=\s*(["'])(.*?)\2/g)) references.push({ url: match[3], navigation: match[1] === 'href' });
    for (const match of text.matchAll(/\bsrcset\s*=\s*(["'])(.*?)\1/g)) {
      for (const item of match[2].split(',')) references.push({ url: item.trim().split(/\s+/)[0] });
    }
  }
  if (filename.endsWith('.css')) {
    for (const match of text.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)) references.push({ url: match[2] });
  }
  if (filename.endsWith('.js')) {
    for (const match of text.matchAll(/(?:\bfrom\s+|\bimport\s*\()(["'])(\.[^"']+)\1/g)) references.push({ url: match[2] });
    // Gallery swaps and PDF links are document-relative, even when the code lives in src/.
    for (const match of text.matchAll(/(["'])(\.\/assets\/[^"']+)\1/g)) references.push({ url: match[2], documentRelative: true });
  }
  for (const { url, navigation, documentRelative } of references) {
    if (!url || /^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(url)) continue;
    const clean = decodeURIComponent(url.split(/[?#]/)[0]);
    if (!clean) continue;
    if (clean.startsWith('/')) throw new Error(`Use portable relative URLs in V4: ${url}`);
    const target = path.resolve(documentRelative ? outputRoot : path.dirname(filename), clean);
    const isInside = target === outputRoot || target.startsWith(`${outputRoot}${path.sep}`);
    // Version navigation may leave /v4/, while all media/module/style references must stay inside it.
    if (!isInside && navigation) continue;
    if (!isInside) throw new Error(`V4 asset leaves its own output: ${url}`);
    try { await access(target); } catch { throw new Error(`Missing local V4 reference in ${path.relative(outputRoot, filename)}: ${url}`); }
    checkedReferences++;
  }
}

console.log(`Built V4: ${outputFiles.length} files, ${checkedReferences} local references verified.`);
console.log(`Preserved ${tables(details).length} exact printed tables, complete ingredients/directions/warnings and all three approved gallery checksums.`);
console.log(`Output: ${outputRoot}`);
