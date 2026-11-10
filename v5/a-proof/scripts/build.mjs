import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const proofRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = path.resolve(proofRoot, '../..');
const outputRoot = path.join(proofRoot, 'dist');
const approvedRoot = path.join(repositoryRoot, 'v3/shopify/assets');
const sourceFiles = ['index.html', 'src/proof.css', 'src/proof.js', 'src/motion.js', 'src/renderer.js'];
const approvedFiles = [
  'belgian-chocolate-wpc-front-retail.webp', 'trayn-logo-256.webp',
  'barlow-800.woff2', 'manrope-variable.woff2',
  'Barlow-Condensed-OFL.txt', 'Manrope-OFL.txt',
];
const assets = [
  ...approvedFiles.map(name => ({ source:path.join(approvedRoot, name), output:`assets/${name}` })),
  { source:path.join(repositoryRoot, 'v5/assets/fiery-slipstream.png'), output:'assets/fiery-slipstream.png' },
  { source:path.join(repositoryRoot, 'v5/assets/chocolate-fragments.png'), output:'assets/chocolate-fragments.png' },
];
const originalAHash = 'f70166ae9b416c645b5672b205bf654c5098adea382bf00b60d6a5bbdd3ccdd7';
const portable = value => value.split(path.sep).join('/');
const inside = (root, filename) => filename === root || filename.startsWith(`${root}${path.sep}`);
const digest = async filename => createHash('sha256').update(await readFile(filename)).digest('hex');

async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes:true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected local proof symlink: ${filename}`);
    result.push(...(entry.isDirectory() ? await walk(filename) : [filename]));
  }
  return result;
}

const originalA = assets.find(asset => asset.output === 'assets/fiery-slipstream.png');
if (await digest(originalA.source) !== originalAHash) throw new Error('The approved original A artwork changed. Preserve its original bytes.');
const html = await readFile(path.join(proofRoot, 'index.html'), 'utf8');
if (/\b(?:lorem ipsum|TODO|placeholder)\b/i.test(html) || /\b(?:href|src)=["']#["']/i.test(html)) {
  throw new Error('The local proof contains unfinished copy or an empty link.');
}
const ids = [...html.matchAll(/\bid\s*=\s*(["'])(.*?)\1/g)].map(match => match[2]);
const uniqueIds = new Set(ids);
if (ids.length !== uniqueIds.size) throw new Error('The local proof contains duplicate HTML IDs.');
let hashLinks = 0;
for (const [, , hash] of html.matchAll(/\bhref\s*=\s*(["'])#([^"']+)\1/g)) {
  if (!uniqueIds.has(decodeURIComponent(hash))) throw new Error(`Missing local proof target: #${hash}`);
  hashLinks++;
}

const files = [...sourceFiles.map(name => ({ source:path.join(proofRoot, name), output:name })), ...assets];
const expected = new Set(files.map(file => file.output));
if (expected.size !== files.length) throw new Error('Two local proof files share an output path.');
await Promise.all(files.map(file => access(file.source)));
await Promise.all(files.map(file => mkdir(path.dirname(path.join(outputRoot, file.output)), { recursive:true })));
await Promise.all(files.map(file => copyFile(file.source, path.join(outputRoot, file.output))));
const outputFiles = await walk(outputRoot);
for (const filename of outputFiles) {
  const relative = portable(path.relative(outputRoot, filename));
  if (!expected.has(relative)) throw new Error(`Unexpected local proof output; inspect it before rebuilding: ${relative}`);
}
for (const file of files) {
  if (await digest(file.source) !== await digest(path.join(outputRoot, file.output))) throw new Error(`Local proof output changed source bytes: ${file.output}`);
}
if (await digest(path.join(outputRoot, originalA.output)) !== originalAHash) throw new Error('The copied A artwork does not match the approved original.');

let checkedReferences = 0;
for (const filename of outputFiles.filter(name => /\.(?:html|css|js)$/i.test(name))) {
  const contents = await readFile(filename, 'utf8'), references = [];
  if (filename.endsWith('.html')) {
    for (const match of contents.matchAll(/\b(href|src|poster)\s*=\s*(["'])(.*?)\2/g)) references.push({ url:match[3], navigation:match[1] === 'href' });
    for (const match of contents.matchAll(/\bsrcset\s*=\s*(["'])(.*?)\1/g)) {
      for (const item of match[2].split(',')) references.push({ url:item.trim().split(/\s+/)[0] });
    }
  }
  if (filename.endsWith('.css')) for (const match of contents.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)) references.push({ url:match[2] });
  if (filename.endsWith('.js')) {
    for (const match of contents.matchAll(/(?:\bfrom\s+|\bimport\s*\()(["'])(\.[^"']+)\1/g)) references.push({ url:match[2] });
    for (const match of contents.matchAll(/new URL\(\s*(["'])(\.[^"']+)\1\s*,\s*import\.meta\.url/g)) references.push({ url:match[2] });
  }
  for (const { url, navigation } of references) {
    if (!url || /^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(url)) continue;
    const clean = decodeURIComponent(url.split(/[?#]/)[0]);
    if (!clean) continue;
    if (clean.startsWith('/')) throw new Error(`Use a portable local proof URL: ${url}`);
    const target = path.resolve(path.dirname(filename), clean);
    if (!inside(outputRoot, target) && navigation) continue;
    if (!inside(outputRoot, target)) throw new Error(`Local proof asset leaves its output: ${url}`);
    try { await access(target); }
    catch { throw new Error(`Missing reference in ${portable(path.relative(outputRoot, filename))}: ${url}`); }
    checkedReferences++;
  }
}
console.log(`Built local A proof: ${outputFiles.length} files, ${checkedReferences} local references, ${hashLinks} valid in-page links.`);
console.log(`Preserved all ${assets.length} assets byte for byte, including the exact approved A SHA-256.`);
console.log(`Local-only output: ${outputRoot}`);
