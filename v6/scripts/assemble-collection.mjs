/**
 * Assemble the approved version collection without publishing it.
 *
 * node v6/scripts/assemble-collection.mjs --baseline  (once, after opening the checkout)
 * node v6/scripts/assemble-collection.mjs --plan      (read-only preflight)
 * node v6/scripts/assemble-collection.mjs             (assemble and verify)
 * node v6/scripts/assemble-collection.mjs --verify    (read-only release verification)
 *
 * The baseline contains every original hash and a complete byte-copy snapshot.
 * No source build, Git operation, hosting helper, or publication runs here.
 */
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const checkoutRoot = path.join(repositoryRoot, 'sites/trayn-nutrition-v2/.sites-checkout');
const distributionRoot = path.join(checkoutRoot, 'dist');
const reportRoot = path.join(repositoryRoot, 'output/sites-all-release-20261110');
const baselinePath = path.join(reportRoot, 'baseline.json');
const snapshotRoot = path.join(reportRoot, 'baseline-dist');
const reportPath = path.join(reportRoot, 'assembly-report.json');
const projectId = 'appgprj_6ad019fa261081918a78a062818d6585';
const scopes = [
  { prefix: 'v4', source: 'v4-ritual/dist' },
  { prefix: 'v5', source: 'v5/dist' },
  { prefix: 'v6', source: 'v6/dist' },
  { prefix: 'v5/proof', source: 'v5/proof/dist' },
  { prefix: 'v5/a-proof', source: 'v5/a-proof/dist' },
  { prefix: 'v5/route-proof', source: 'v5/route-proof/dist' },
];
const longestScopes = [...scopes].sort((a, b) => b.prefix.length - a.prefix.length);
const runtimeExtensions = new Set(['.html', '.css', '.js', '.mjs', '.json', '.webp', '.png', '.jpg', '.jpeg', '.avif', '.gif', '.svg', '.ico', '.mp4', '.webm', '.glb', '.gltf', '.bin', '.hdr', '.ktx2', '.woff2', '.woff', '.ttf', '.otf', '.txt', '.pdf', '.wasm']);
const excludedBuildMetadata = new Set(['.build-report.json']);
const portable = value => value.split(path.sep).join('/');
const inside = (root, filename) => filename === root || filename.startsWith(`${root}${path.sep}`);
const hashBytes = value => createHash('sha256').update(value).digest('hex');
const fileHash = async filename => hashBytes(await readFile(filename));
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escapeHtml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function resolveInside(root, relative) {
  if (typeof relative !== 'string' || !relative || relative.includes('\\') || relative.startsWith('/') || relative.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error(`Invalid relative artifact path: ${String(relative)}`);
  }
  const absolute = path.resolve(root, ...relative.split('/'));
  if (!inside(root, absolute) || absolute === root) throw new Error(`Artifact path leaves its root: ${relative}`);
  return absolute;
}

async function listFiles(root, optional = false, relative = '') {
  let entries;
  try { entries = await readdir(relative ? resolveInside(root, relative) : root, { withFileTypes: true }); }
  catch (error) { if (optional && error.code === 'ENOENT') return []; throw error; }
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const name = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Symbolic links are not allowed in artifacts: ${name}`);
    if (entry.isDirectory()) files.push(...await listFiles(root, false, name));
    else if (entry.isFile()) files.push(name);
    else throw new Error(`Unsupported artifact entry: ${name}`);
  }
  return files;
}

async function hashTree(root) {
  const records = {};
  for (const name of await listFiles(root)) {
    const filename = resolveInside(root, name);
    records[name] = { sha256: await fileHash(filename), bytes: (await lstat(filename)).size };
  }
  return records;
}

function assertMapsIdentical(before, after, label) {
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const name of names) if (!before[name] || !after[name] || before[name].sha256 !== after[name].sha256 || before[name].bytes !== after[name].bytes) {
    throw new Error(`${label}: ${name}`);
  }
}

async function assertCheckout() {
  const manifest = JSON.parse(await readFile(path.join(checkoutRoot, '.openai/hosting.json'), 'utf8'));
  if (manifest.project_id !== projectId || manifest.static?.directory !== 'dist') throw new Error('The checkout is not the selected static TRAYN prototype collection.');
  for (const directory of [checkoutRoot, distributionRoot]) if ((await lstat(directory)).isSymbolicLink()) throw new Error(`Unexpected symlink at ${directory}`);
}

function scopeFor(name) {
  return longestScopes.find(scope => name.startsWith(`${scope.prefix}/`));
}

function generatedPath(name) {
  const scope = scopeFor(name);
  if (!scope) return false;
  const relative = name.slice(scope.prefix.length + 1);
  return relative === 'index.html' || excludedBuildMetadata.has(relative) || /^(?:src|assets|vendor)\//.test(relative);
}

function isProtected(name, baseline) {
  if (name === 'index.html') return false;
  if (name === '404.html') return !baseline.chooser404Identical;
  return !generatedPath(name);
}

function forbiddenRuntimePath(name) {
  return /(?:^|\/)(?:\.git|\.openai|\.github|\.vscode|node_modules|production|raw|qa|output|scripts|docs|reports?|screenshots?|captures?|playwright|tests?)(?:\/|$)/i.test(name)
    || /(?:^|\/)(?:\.env(?:\..*)?|(?:credentials?|secrets?|auth|hosting|sources|provenance|baseline|assembly-report)(?:[.-][^/]*)?\.json|package(?:-lock)?\.json|[^/]+\.map|\.build-report\.json)$/i.test(name);
}

function extractAnchors(html) {
  return [...html.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1[^>]*>/gi)].map(match => match[2]);
}

function assertOriginalLinks(original, amended) {
  const count = values => values.reduce((result, value) => result.set(value, (result.get(value) ?? 0) + 1), new Map());
  const previous = count(extractAnchors(original)), current = count(extractAnchors(amended));
  for (const [href, amount] of previous) if ((current.get(href) ?? 0) < amount) throw new Error(`An original chooser link was removed: ${href}`);
}

function buildChooser(original) {
  const navMatch = /<nav\b[^>]*aria-label=["']Website versions["'][^>]*>[\s\S]*?<\/nav>/i.exec(original);
  if (!navMatch) throw new Error('The original chooser version navigation was not found.');
  let navigation = navMatch[0];
  const known = [
    ['/v4/', 'V4 — Your Daily Ritual'],
    ['/v5/', 'V5 — Chocolate, Every Day · Current A'],
    ['/v6/', 'V6 — Find your TRAYN · WHEY, YEAST Protein & Radiance'],
  ];
  for (const [href, label] of known) {
    const expression = new RegExp(`<a\\b([^>]*\\bhref\\s*=\\s*(["'])${escapeRegExp(href)}\\2[^>]*)>[\\s\\S]*?<\\/a>`, 'gi');
    const existing = [...navigation.matchAll(expression)];
    if (existing.length > 1) throw new Error(`The chooser contains duplicate version entries for ${href}`);
    if (existing.length) {
      if (href === '/v5/') navigation = navigation.replace(expression, `<a$1>${escapeHtml(label)}</a>`);
    } else {
      const entry = `        <a href="${href}">${escapeHtml(label)}</a>\n`;
      const draftIndex = navigation.indexOf('        <a href="/v2/drafts/">');
      navigation = draftIndex >= 0 ? `${navigation.slice(0, draftIndex)}${entry}${navigation.slice(draftIndex)}` : navigation.replace(/\s*<\/nav>$/i, `\n${entry}      </nav>`);
    }
  }
  const studies = [
    ['/v5/proof/', 'V5 — Original package-to-flavour proof'],
    ['/v5/a-proof/', 'V5 — Independent A artwork proof'],
    ['/v5/route-proof/', 'V5 — Continuous fire route proof'],
  ];
  const missing = studies.filter(([href]) => !extractAnchors(navigation).includes(href));
  if (missing.length) {
    const block = `\n        <ul class="draft-links" aria-label="V5 motion studies">\n${missing.map(([href, label]) => `          <li><a href="${href}">${escapeHtml(label)}</a></li>`).join('\n')}\n        </ul>\n      `;
    navigation = navigation.replace(/\s*<\/nav>$/i, `${block}</nav>`);
  }
  let amended = original.replace(navMatch[0], navigation);
  amended = amended.replace('Explore After Dark, Under Tension, Slipstream, Your Daily Ritual, Chocolate, Every Day, and the three opening studies.', 'Explore all six versions, the three opening studies, and the independent V5 motion proofs.');
  amended = amended.replace('Design and packaging concepts. Not for sale.', 'Design studies and packaging concepts. WHEY links to the TRAYN store; YEAST Protein and Radiance are in development.');
  assertOriginalLinks(original, amended);
  for (const [href] of [...known, ...studies]) if (!extractAnchors(amended).includes(href)) throw new Error(`A required chooser destination is missing: ${href}`);
  return amended;
}

async function readBaseline() {
  const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
  if (baseline.schemaVersion !== 1 || baseline.projectId !== projectId || baseline.distributionRoot !== distributionRoot || baseline.snapshotRoot !== snapshotRoot || !baseline.files?.['index.html']) {
    throw new Error('The release baseline does not match this checkout.');
  }
  for (const [name, record] of Object.entries(baseline.files)) {
    resolveInside(distributionRoot, name);
    if (!/^[a-f0-9]{64}$/.test(record.sha256) || !Number.isSafeInteger(record.bytes) || record.bytes < 0) throw new Error(`Invalid baseline record: ${name}`);
  }
  const snapshot = await hashTree(snapshotRoot);
  assertMapsIdentical(baseline.files, snapshot, 'The byte-copy baseline snapshot changed');
  return baseline;
}

async function makeBaseline() {
  try { await lstat(baselinePath); throw new Error('A baseline already exists; it must not be overwritten.'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const files = await hashTree(distributionRoot);
  if (!files['index.html'] || !files['v1/index.html'] || !files['v2/index.html'] || !files['v3/index.html']) throw new Error('The existing collection is missing its chooser or original V1–V3 pages.');
  await mkdir(reportRoot, { recursive: true });
  await mkdir(snapshotRoot); // Refuse to reuse a partial or earlier backup.
  for (const name of Object.keys(files)) {
    const target = resolveInside(snapshotRoot, name);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(resolveInside(distributionRoot, name), target, constants.COPYFILE_EXCL);
  }
  assertMapsIdentical(files, await hashTree(snapshotRoot), 'The baseline copy differs from the live checkout');
  assertMapsIdentical(files, await hashTree(distributionRoot), 'The checkout changed while recording its baseline');
  const baseline = {
    schemaVersion: 1, createdAt: new Date().toISOString(), projectId, distributionRoot, snapshotRoot,
    chooser404Identical: Boolean(files['404.html'] && files['404.html'].sha256 === files['index.html'].sha256),
    files,
  };
  await writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, { flag: 'wx' });
  console.log(`Recorded ${Object.keys(files).length} original files and a verified byte-copy snapshot.\n${baselinePath}`);
}

async function sourceInventory() {
  const inventory = new Map(), excluded = [], counts = [];
  for (const scope of scopes) {
    const root = resolveInside(repositoryRoot, scope.source);
    const names = await listFiles(root);
    let count = 0;
    if (!names.includes('index.html')) throw new Error(`Build ${scope.source} before collection assembly.`);
    for (const name of names) {
      if (excludedBuildMetadata.has(name)) { excluded.push(`${scope.prefix}/${name}`); continue; }
      if (!generatedPath(`${scope.prefix}/${name}`) || forbiddenRuntimePath(name)) throw new Error(`Non-runtime file in a current build: ${scope.source}/${name}`);
      if (!runtimeExtensions.has(path.extname(name).toLowerCase()) && !/(?:^|\/)LICENSE(?:\.[^/]*)?$/i.test(name)) throw new Error(`Unexpected runtime file type: ${scope.source}/${name}`);
      const target = `${scope.prefix}/${name}`;
      if (inventory.has(target)) throw new Error(`Two builds write the same artifact: ${target}`);
      const filename = resolveInside(root, name);
      inventory.set(target, { source: filename, sha256: await fileHash(filename), bytes: (await lstat(filename)).size });
      count++;
    }
    counts.push({ version: scope.prefix, files: count });
  }
  return { inventory, excluded, counts };
}

async function verifyProtected(baseline, current) {
  let checked = 0;
  for (const [name, record] of Object.entries(baseline.files)) if (isProtected(name, baseline)) {
    if (!current[name] || current[name].sha256 !== record.sha256 || current[name].bytes !== record.bytes) throw new Error(`A protected collection file changed: ${name}`);
    checked++;
  }
  for (const name of Object.keys(current)) if (isProtected(name, baseline) && !Object.hasOwn(baseline.files, name)) throw new Error(`A non-version file appeared after the baseline: ${name}`);
  return checked;
}

function collectReferences(filename, text) {
  const references = [];
  if (/\.(?:html|svg)$/i.test(filename)) {
    for (const match of text.matchAll(/\b(href|src|poster|data-fallback-src)\s*=\s*(["'])(.*?)\2/gi)) references.push({ url: match[3], navigation: match[1].toLowerCase() === 'href' });
    for (const match of text.matchAll(/\bsrcset\s*=\s*(["'])(.*?)\1/gi)) if (!match[2].trim().startsWith('data:')) for (const item of match[2].split(',')) references.push({ url: item.trim().split(/\s+/)[0] });
    for (const match of text.matchAll(/<script\b[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      for (const url of Object.values(JSON.parse(match[1]).imports ?? {})) if (!url.endsWith('/')) references.push({ url });
    }
  }
  if (filename.endsWith('.css')) for (const match of text.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)) references.push({ url: match[2] });
  if (/\.m?js$/i.test(filename)) {
    for (const match of text.matchAll(/(?:\bfrom\s+|\bimport\s*\(|\bimport\s+)(["'])(\.[^"']+)\1/g)) references.push({ url: match[2] });
    for (const match of text.matchAll(/new URL\(\s*(["'])(\.[^"']+)\1\s*,\s*import\.meta\.url/g)) references.push({ url: match[2] });
    if (!filename.includes('/vendor/')) for (const match of text.matchAll(/(["'])(\.\/assets\/[^"']+)\1/g)) references.push({ url: match[2], documentRelative: true });
  }
  return references;
}

async function verifyReferences(inventory, available, chooser) {
  const pages = [{ name: 'index.html', text: chooser }];
  for (const [name, record] of inventory) if (/\.(?:html|css|m?js|svg)$/i.test(name)) pages.push({ name, text: await readFile(record.source, 'utf8') });
  let checked = 0, htmlFiles = 0;
  for (const { name, text } of pages) {
    if (/\.(?:html)$/i.test(name)) htmlFiles++;
    if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bsk_live_[a-zA-Z0-9]{12,}/.test(text)) throw new Error(`A credential pattern was found in runtime output: ${name}`);
    const ids = new Set([...text.matchAll(/\bid\s*=\s*(["'])(.*?)\1/g)].map(match => match[2]));
    for (const { url, navigation, documentRelative } of collectReferences(name, text)) {
      if (!url || url.startsWith('?')) continue;
      if (/^(?:https?:)?\/\/(?:localhost|127(?:\.\d+){3}|\[::1\])(?::|\/|$)/i.test(url)) throw new Error(`A loopback reference cannot be published: ${name} → ${url}`);
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(url)) continue;
      if (url.startsWith('#')) {
        if (navigation && url.length > 1 && !ids.has(decodeURIComponent(url.slice(1)))) throw new Error(`An in-page link has no target: ${name} → ${url}`);
        continue;
      }
      const clean = decodeURIComponent(url.replace(/&amp;/g, '&').split(/[?#]/)[0]);
      if (!clean) continue;
      const scope = scopeFor(name);
      const base = documentRelative && scope ? path.join(distributionRoot, scope.prefix) : path.dirname(resolveInside(distributionRoot, name));
      const target = clean.startsWith('/') ? path.resolve(distributionRoot, `.${clean}`) : path.resolve(base, clean);
      if (!inside(distributionRoot, target)) throw new Error(`A runtime reference leaves the collection: ${name} → ${url}`);
      let relative = portable(path.relative(distributionRoot, target));
      if (!relative || clean.endsWith('/') || !available.has(relative) && available.has(`${relative}/index.html`)) relative = relative ? `${relative}/index.html` : 'index.html';
      if (!available.has(relative)) throw new Error(`A local runtime reference is missing: ${name} → ${url}`);
      checked++;
    }
  }
  return { localReferences: checked, htmlFiles };
}

async function prepare() {
  const baseline = await readBaseline();
  const current = await hashTree(distributionRoot);
  const protectedFiles = await verifyProtected(baseline, current);
  const { inventory, excluded, counts } = await sourceInventory();
  const original = await readFile(path.join(snapshotRoot, 'index.html'), 'utf8');
  const chooser = buildChooser(original), chooserHash = hashBytes(chooser);
  if (![baseline.files['index.html'].sha256, chooserHash].includes(current['index.html']?.sha256)) throw new Error('The chooser changed outside this release assembly.');
  if (baseline.chooser404Identical && ![baseline.files['404.html'].sha256, chooserHash].includes(current['404.html']?.sha256)) throw new Error('The compatibility 404 changed outside this release assembly.');
  const stale = Object.keys(current).filter(name => generatedPath(name) && !inventory.has(name));
  const available = new Set(Object.keys(current).filter(name => !stale.includes(name)));
  for (const name of inventory.keys()) available.add(name);
  const references = await verifyReferences(inventory, available, chooser);
  return { baseline, current, protectedFiles, inventory, excluded, counts, chooser, chooserHash, stale, ...references };
}

async function verifyAssembly(plan) {
  const current = await hashTree(distributionRoot);
  await verifyProtected(plan.baseline, current);
  for (const [name, record] of plan.inventory) if (current[name]?.sha256 !== record.sha256 || current[name]?.bytes !== record.bytes) throw new Error(`Built-file bytes differ after assembly: ${name}`);
  for (const name of Object.keys(current)) if (generatedPath(name) && !plan.inventory.has(name)) throw new Error(`A stale runtime file remains: ${name}`);
  if (current['index.html']?.sha256 !== plan.chooserHash) throw new Error('The assembled chooser differs from its reviewed plan.');
  if (plan.baseline.chooser404Identical && current['404.html']?.sha256 !== plan.chooserHash) throw new Error('The original chooser-compatible 404 was not updated consistently.');
  const references = await verifyReferences(plan.inventory, new Set(Object.keys(current)), await readFile(path.join(distributionRoot, 'index.html'), 'utf8'));
  return { current, ...references };
}

async function assemble(plan) {
  // Every unlink is a single file inside a validated authorized runtime subtree.
  // Independent proof directories never fall through to the parent V5 scope.
  for (const name of plan.stale) {
    const absolute = resolveInside(distributionRoot, name);
    if (!generatedPath(name) || isProtected(name, plan.baseline) || !inside(distributionRoot, absolute)) throw new Error(`Refusing stale-file removal outside an authorized subtree: ${name}`);
    if (!(await lstat(absolute)).isFile()) throw new Error(`A stale-file target is no longer a regular file: ${name}`);
    await unlink(absolute);
  }
  for (const [name, record] of plan.inventory) {
    const target = resolveInside(distributionRoot, name);
    if (!generatedPath(name) || forbiddenRuntimePath(name)) throw new Error(`Refusing a non-runtime overlay: ${name}`);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(record.source, target);
  }
  await writeFile(path.join(distributionRoot, 'index.html'), plan.chooser);
  if (plan.baseline.chooser404Identical) await writeFile(path.join(distributionRoot, '404.html'), plan.chooser);
  const verified = await verifyAssembly(plan);
  const report = {
    schemaVersion: 1, assembledAt: new Date().toISOString(), projectId, distributionRoot, baselinePath, snapshotRoot,
    published: false, protectedFiles: plan.protectedFiles, sourceFiles: plan.inventory.size,
    versions: plan.counts, excludedBuildMetadata: plan.excluded, removedStaleRuntime: plan.stale,
    compatibility404Updated: plan.baseline.chooser404Identical, originalChooserLinksPreserved: true,
    localReferences: verified.localReferences, htmlFiles: verified.htmlFiles,
    chooserSha256: plan.chooserHash, files: verified.current,
  };
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Assembled ${plan.inventory.size} current runtime files across ${scopes.length} version/proof paths. Preserved ${plan.protectedFiles} protected files byte for byte; removed ${plan.stale.length} stale generated files.\nVerified ${verified.localReferences} local references. No publication performed.\n${reportPath}`);
}

const arguments_ = process.argv.slice(2);
if (arguments_.length > 1 || arguments_.some(value => !['--baseline', '--plan', '--verify', '--help'].includes(value))) throw new Error('Use --baseline, --plan, --verify, --help, or no argument.');
if (arguments_[0] === '--help') {
  console.log('Usage: node v6/scripts/assemble-collection.mjs [--baseline|--plan|--verify]\n--baseline snapshots the current collection once. --plan is read-only. No flag assembles; --verify checks the assembled collection. This script never publishes.');
} else {
  await assertCheckout();
  if (arguments_[0] === '--baseline') await makeBaseline();
  else {
    const plan = await prepare();
    if (arguments_[0] === '--plan') console.log(JSON.stringify({ runtimeFiles: plan.inventory.size, versions: plan.counts, protectedFiles: plan.protectedFiles, excluded: plan.excluded, staleRuntimeFiles: plan.stale, compatibility404Updated: plan.baseline.chooser404Identical, localReferences: plan.localReferences, htmlFiles: plan.htmlFiles }, null, 2));
    else if (arguments_[0] === '--verify') { const verified = await verifyAssembly(plan); console.log(`Verified ${plan.inventory.size} current files, ${plan.protectedFiles} protected files, and ${verified.localReferences} references. No files changed.`); }
    else await assemble(plan);
  }
}
