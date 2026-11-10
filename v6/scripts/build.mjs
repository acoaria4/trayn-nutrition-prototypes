import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = path.resolve(projectRoot, '..');
const outputRoot = path.join(projectRoot, 'dist');
const approvedAssetRoot = path.join(repositoryRoot, 'v3', 'shopify', 'assets');
const detailMarker = '<!-- PRODUCT_DETAILS -->';
const runtimeAssetExtensions = new Set(['.webp', '.png', '.jpg', '.jpeg', '.avif', '.gif', '.svg', '.mp4', '.webm', '.glb', '.gltf', '.bin', '.hdr', '.ktx2', '.woff2', '.woff', '.txt']);
const digest = async filename => createHash('sha256').update(await readFile(filename)).digest('hex');
const portable = value => value.split(path.sep).join('/');
const inside = (root, filename) => filename === root || filename.startsWith(`${root}${path.sep}`);
const plainText = value => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const tables = value => [...value.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(match => match[0]);

async function walk(directory, optional = false) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (optional && error.code === 'ENOENT') return []; throw error; }
  const files = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symbolic link: ${path.join(directory, entry.name)}`);
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(filename));
    else files.push(filename);
  }
  return files;
}

async function preserveCopy(source, target) {
  await mkdir(path.dirname(target), { recursive: true });
  try {
    await access(target);
    if (await digest(source) !== await digest(target)) throw new Error(`Existing asset differs from its approved source: ${portable(path.relative(projectRoot, target))}`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await copyFile(source, target);
  }
}

const approvedCopies = [
  ['trayn-logo-256.webp', 'assets/brand/trayn-logo-256.webp'],
  ['barlow-800.woff2', 'assets/fonts/barlow-800.woff2'],
  ['manrope-variable.woff2', 'assets/fonts/manrope-variable.woff2'],
  ['Barlow-Condensed-OFL.txt', 'assets/fonts/Barlow-Condensed-OFL.txt'],
  ['Manrope-OFL.txt', 'assets/fonts/Manrope-OFL.txt'],
  ['belgian-chocolate-wpc-back-manufacturer-blank.webp', 'assets/products/whey-back.webp'],
  ['belgian-chocolate-wpc-label-manufacturer-blank.webp', 'assets/products/whey-label.webp'],
];
await Promise.all(approvedCopies.map(([source, target]) => preserveCopy(path.join(approvedAssetRoot, source), path.join(projectRoot, target))));
await preserveCopy(path.join(repositoryRoot, 'v5', 'src', 'label-data.js'), path.join(projectRoot, 'src', 'label-data.js'));

const [htmlSource, approvedRetail] = await Promise.all([
  readFile(path.join(projectRoot, 'index.html'), 'utf8'),
  readFile(path.join(repositoryRoot, 'v3', 'shopify', 'product-content', 'belgian-chocolate', 'description.html'), 'utf8'),
]);
const detailsStart = approvedRetail.indexOf('<details ');
if (detailsStart < 0) throw new Error('Approved retail disclosures were not found.');
const approvedDetails = approvedRetail.slice(detailsStart).trim();
const localDetailsPath = path.join(projectRoot, 'src', 'label-content.html');
let details;
try { details = await readFile(localDetailsPath, 'utf8'); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  await writeFile(localDetailsPath, `${approvedDetails}\n`);
  details = approvedDetails;
}
if (plainText(details) !== plainText(approvedDetails) || JSON.stringify(tables(details)) !== JSON.stringify(tables(approvedDetails)) || tables(details).length !== 4) {
  throw new Error('V6 WHEY disclosures or printed nutrition/amino-acid tables differ from the approved retail source.');
}
if (htmlSource.split(detailMarker).length !== 2) throw new Error('V6 index.html must contain exactly one PRODUCT_DETAILS marker.');
const html = htmlSource.replace(detailMarker, details.trim());
if (/\b(?:lorem ipsum|TODO)\b/i.test(html) || /\b(?:href|src)=["']#["']/i.test(html)) throw new Error('V6 contains unfinished copy or an empty link.');
const ids = [...html.matchAll(/\bid\s*=\s*(["'])(.*?)\1/g)].map(match => match[2]);
const uniqueIds = new Set(ids);
if (uniqueIds.size !== ids.length) throw new Error('V6 contains duplicate element IDs.');
let inPageLinks = 0;
for (const [, , hash] of html.matchAll(/\bhref\s*=\s*(["'])#([^"']+)\1/g)) {
  if (!uniqueIds.has(decodeURIComponent(hash))) throw new Error(`Missing V6 in-page destination: #${hash}`);
  inPageLinks++;
}

const sourceManifest = JSON.parse(await readFile(path.join(projectRoot, 'assets', 'products', 'sources.json'), 'utf8'));
for (const item of sourceManifest.assets) {
  const source = path.resolve(projectRoot, 'assets', 'products', item.file);
  if (!inside(path.join(projectRoot, 'assets', 'products'), source)) throw new Error('Invalid source-asset path.');
  if (await digest(source) !== item.sha256) throw new Error(`An original product image changed: ${item.file}`);
}
const fileRecords = [
  ...(await walk(path.join(projectRoot, 'src'))).filter(filename => /\.(?:js|css)$/i.test(filename)),
  ...(await walk(path.join(projectRoot, 'vendor'), true)),
  ...(await walk(path.join(projectRoot, 'assets'))).filter(filename => !portable(path.relative(path.join(projectRoot, 'assets'), filename)).startsWith('production/') && runtimeAssetExtensions.has(path.extname(filename).toLowerCase())),
].map(source => ({ source, relative: portable(path.relative(projectRoot, source)) }));
if (!fileRecords.some(record => record.relative === 'src/main.js')) throw new Error('V6 main module is missing.');
const fileMap = new Map(fileRecords.map(record => [record.relative, record]));
fileMap.set('index.html', { relative: 'index.html' });

let checkedReferences = 0;
for (const record of [{ relative: 'index.html', text: html }, ...fileRecords.filter(record => /\.(?:js|css|svg)$/i.test(record.relative))]) {
  const text = record.text ?? await readFile(record.source, 'utf8');
  const references = [];
  if (/\.(?:html|svg)$/i.test(record.relative)) {
    for (const match of text.matchAll(/\b(href|src|poster)\s*=\s*(["'])(.*?)\2/g)) references.push({ url: match[3], navigation: match[1] === 'href' });
    for (const match of text.matchAll(/\bsrcset\s*=\s*(["'])(.*?)\1/g)) for (const item of match[2].split(',')) references.push({ url: item.trim().split(/\s+/)[0] });
  }
  if (record.relative.endsWith('.css')) for (const match of text.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)) references.push({ url: match[2] });
  if (record.relative.endsWith('.js')) {
    for (const match of text.matchAll(/(?:\bfrom\s+|\bimport\s*\()(["'])(\.[^"']+)\1/g)) references.push({ url: match[2] });
    for (const match of text.matchAll(/new URL\(\s*(["'])(\.[^"']+)\1\s*,\s*import\.meta\.url/g)) references.push({ url: match[2] });
    if (!record.relative.startsWith('vendor/')) for (const match of text.matchAll(/(["'])(\.\/assets\/[^"']+)\1/g)) references.push({ url: match[2], documentRelative: true });
  }
  for (const { url, navigation, documentRelative } of references) {
    if (!url || /^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(url)) continue;
    const clean = decodeURIComponent(url.split(/[?#]/)[0]);
    if (!clean) continue;
    if (clean.startsWith('/')) throw new Error(`V6 uses a non-portable local reference: ${url}`);
    const target = path.resolve(documentRelative ? projectRoot : path.dirname(path.join(projectRoot, record.relative)), clean);
    if (!inside(projectRoot, target)) { if (navigation) continue; throw new Error(`A V6 reference leaves its version: ${url}`); }
    const relative = portable(path.relative(projectRoot, target));
    if (!fileMap.has(relative)) throw new Error(`Missing runtime reference in ${record.relative}: ${url}`);
    checkedReferences++;
  }
}

await mkdir(outputRoot, { recursive: true });
await Promise.all(fileRecords.map(async ({ source, relative }) => {
  const target = path.resolve(outputRoot, relative);
  if (!inside(outputRoot, target)) throw new Error('Invalid generated output path.');
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(source, target);
}));
await writeFile(path.join(outputRoot, 'index.html'), html);
for (const record of fileRecords.filter(record => record.relative.startsWith('assets/'))) {
  if (await digest(record.source) !== await digest(path.join(outputRoot, record.relative))) throw new Error(`An asset changed during output copying: ${record.relative}`);
}
const report = { version: 'v6', files: fileRecords.length + 1, assets: fileRecords.filter(record => record.relative.startsWith('assets/')).length, localReferences: checkedReferences, inPageLinks, printedTables: 4, originalProductImages: sourceManifest.assets.length, localOnly: true };
await writeFile(path.join(outputRoot, '.build-report.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`Built local V6: ${report.files} files, ${report.assets} assets, ${checkedReferences} local references, ${inPageLinks} in-page links.`);
console.log(`Verified all ${sourceManifest.assets.length} original product-image checksums, approved WHEY artwork and four exact printed tables.`);
console.log(`Local-only output: ${outputRoot}`);
