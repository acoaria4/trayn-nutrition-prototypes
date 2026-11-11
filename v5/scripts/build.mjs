import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { labelData } from '../src/label-data.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = path.resolve(projectRoot, '..');
const outputRoot = path.join(projectRoot, 'dist');
const retailRoot = path.join(repositoryRoot, 'v3', 'shopify');
const approvedAssetRoot = path.join(retailRoot, 'assets');
const localAssetRoot = path.join(projectRoot, 'assets');
const detailMarker = '<!-- PRODUCT_DETAILS -->';
const approvedAssets = [
  'belgian-chocolate-wpc-front-retail.webp',
  'belgian-chocolate-wpc-back-manufacturer-blank.webp',
  'belgian-chocolate-wpc-label-manufacturer-blank.webp',
  'trayn-logo-256.webp',
  'barlow-800.woff2',
  'manrope-variable.woff2',
  'Barlow-Condensed-OFL.txt',
  'Manrope-OFL.txt',
];
const sourceFiles = [
  'src/main.js', 'src/style.css', 'src/label-data.js',
  'src/journey.js', 'src/journey.css',
  'src/a-journey-motion.js', 'src/a-artwork.js', 'src/a-wave.js',
  'src/a-fire-material.js', 'src/a-scene-art.js',
  'src/a-flame-shape.js',
];
const localAssetNames = ['fiery-slipstream.png', 'chocolate-fragments.png', 'mixing-illustration.png'];
const originalAHash = 'f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7';
// These generated files belonged to the rejected renderers. Historical source
// files remain untouched; only this explicit list may be removed from dist.
const retiredOutputs = [
  'src/journey-motion.js', 'src/flame.js', 'src/fire-emission.js',
  'assets/fire-flow-material.png', 'assets/fire-plumes-v14.png',
];
const portable = (value) => value.split(path.sep).join('/');
const insideOutput = filename => filename === outputRoot || filename.startsWith(`${outputRoot}${path.sep}`);
const fileDigest = async filename => createHash('sha256').update(await readFile(filename)).digest('hex');

async function walk(directory, optional = false) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (optional && error.code === 'ENOENT') return []; throw error; }
  const result = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symbolic link: ${path.join(directory, entry.name)}`);
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await walk(absolute));
    else result.push(absolute);
  }
  return result;
}

const [htmlSource, details, approvedRetail] = await Promise.all([
  readFile(path.join(projectRoot, 'index.html'), 'utf8'),
  readFile(path.join(projectRoot, 'src', 'label-content.html'), 'utf8'),
  readFile(path.join(retailRoot, 'product-content', 'belgian-chocolate', 'description.html'), 'utf8'),
]);
if (htmlSource.split(detailMarker).length !== 2) throw new Error('V5 index.html must contain exactly one PRODUCT_DETAILS marker.');
const approvedDetails = approvedRetail.slice(approvedRetail.indexOf('<details ')).trim();
const plainText = (value) => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
if (plainText(details) !== plainText(approvedDetails)) throw new Error('V5 product disclosures differ from the approved retail information.');
const tables = (value) => [...value.matchAll(/<table\b[\s\S]*?<\/table>/g)].map((match) => match[0]);
if (tables(details).length !== 4 || JSON.stringify(tables(details)) !== JSON.stringify(tables(approvedDetails))) {
  throw new Error('V5 printed nutrition or amino-acid tables have changed.');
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
  throw new Error('V5 contains unfinished placeholder copy or an empty link.');
}
const ids = [...html.matchAll(/\bid\s*=\s*(["'])(.*?)\1/g)].map((match) => match[2]);
const uniqueIds = new Set(ids);
if (uniqueIds.size !== ids.length) throw new Error(`Duplicate V5 IDs: ${[...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].join(', ')}`);
let hashLinks = 0;
for (const [, , hash] of html.matchAll(/\bhref\s*=\s*(["'])#([^"']+)\1/g)) {
  if (!uniqueIds.has(decodeURIComponent(hash))) throw new Error(`Missing V5 in-page target: #${hash}`);
  hashLinks++;
}
if (!uniqueIds.has('product-directions')) throw new Error('V5 must keep the full-directions disclosure target.');

const originalAPath = path.join(localAssetRoot, 'fiery-slipstream.png');
if (await fileDigest(originalAPath) !== originalAHash) throw new Error('The original approved A artwork changed. Preserve its exact source bytes.');
const assets = [
  ...approvedAssets.map((name) => ({ source: path.join(approvedAssetRoot, name), output: `assets/${name}` })),
  ...localAssetNames.map((name) => ({ source: path.join(localAssetRoot, name), output: `assets/${name}` })),
];
const assetNames = assets.map((asset) => asset.output.toLowerCase());
if (new Set(assetNames).size !== assetNames.length) throw new Error('A V5 local asset collides with an approved asset; preserve approved originals.');
for (const asset of assets) await access(asset.source);
for (const name of sourceFiles) await access(path.join(projectRoot, name));

// Preflight above completes before touching generated output. Resolve and check
// each literal target inside the intended dist directory; never remove a tree.
for (const relative of retiredOutputs) {
  const target = path.resolve(outputRoot, relative);
  if (!insideOutput(target) || target === outputRoot) throw new Error(`Invalid retired output path: ${relative}`);
  try { await unlink(target); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
await mkdir(path.join(outputRoot, 'src'), { recursive: true });
await Promise.all(assets.map((asset) => mkdir(path.dirname(path.join(outputRoot, asset.output)), { recursive: true })));
await Promise.all([
  writeFile(path.join(outputRoot, 'index.html'), html),
  ...assets.map((asset) => copyFile(asset.source, path.join(outputRoot, asset.output))),
  ...sourceFiles.map((name) => copyFile(path.join(projectRoot, name), path.join(outputRoot, name))),
]);
const expectedOutputs = new Set(['index.html', ...assets.map((asset) => asset.output), ...sourceFiles]);
const outputFiles = await walk(outputRoot);
for (const filename of outputFiles) {
  const relative = portable(path.relative(outputRoot, filename));
  if (!expectedOutputs.has(relative)) throw new Error(`Unexpected generated output; inspect before rebuilding: ${relative}`);
}
for (const asset of assets) {
  if (await fileDigest(asset.source) !== await fileDigest(path.join(outputRoot, asset.output))) throw new Error(`V5 copied asset changed source bytes: ${asset.output}`);
}
if (await fileDigest(path.join(outputRoot, 'assets/fiery-slipstream.png')) !== originalAHash) throw new Error('The built A artwork does not match the approved original.');

let checkedReferences = 0;
for (const filename of outputFiles.filter((name) => /\.(?:html|css|js|svg)$/i.test(name))) {
  const text = await readFile(filename, 'utf8');
  const references = [];
  if (/\.(?:html|svg)$/i.test(filename)) {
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
    for (const match of text.matchAll(/new URL\(\s*(["'])(\.[^"']+)\1\s*,\s*import\.meta\.url/g)) references.push({ url: match[2] });
    for (const match of text.matchAll(/(["'])(\.\/assets\/[^"']+)\1/g)) references.push({ url: match[2], documentRelative: true });
  }
  for (const { url, navigation, documentRelative } of references) {
    if (!url || /^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(url)) continue;
    const clean = decodeURIComponent(url.split(/[?#]/)[0]);
    if (!clean) continue;
    if (clean.startsWith('/')) throw new Error(`Use portable relative URLs in V5: ${url}`);
    const target = path.resolve(documentRelative ? outputRoot : path.dirname(filename), clean);
    const isInside = target === outputRoot || target.startsWith(`${outputRoot}${path.sep}`);
    // Only version navigation may leave /v5/; media, style and modules remain within it.
    if (!isInside && navigation) continue;
    if (!isInside) throw new Error(`V5 asset leaves its own output: ${url}`);
    try { await access(target); } catch { throw new Error(`Missing local V5 reference in ${portable(path.relative(outputRoot, filename))}: ${url}`); }
    checkedReferences++;
  }
}
console.log(`Built local V5 A: ${outputFiles.length} files, ${assets.length} assets, ${checkedReferences} local references and ${hashLinks} valid in-page links.`);
console.log(`Preserved exact original A SHA-256, all copied asset bytes, 4 exact printed tables, complete ingredients/directions/warnings and all three approved gallery checksums.`);
console.log(`Local-only output: ${outputRoot}`);
