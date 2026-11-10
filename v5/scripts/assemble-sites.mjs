import { createHash } from 'node:crypto';
import { cp, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const checkout = path.join(repositoryRoot, 'sites/trayn-nutrition-v2/.sites-checkout');
const distribution = path.join(checkout, 'dist');
const sourceRoot = path.join(repositoryRoot, 'v5/dist');
const targetRoot = path.join(distribution, 'v5');
const baseline = JSON.parse(await readFile(path.join(repositoryRoot, 'output/sites-v5/baseline.json'), 'utf8'));
const manifest = JSON.parse(await readFile(path.join(checkout, '.openai/hosting.json'), 'utf8'));
if (manifest.project_id !== 'appgprj_6ad019fa261081918a78a062818d6585' || manifest.static?.directory !== 'dist') {
  throw new Error('The checkout is not the selected static prototype collection.');
}
const digest = async (filename) => createHash('sha256').update(await readFile(filename)).digest('hex');
const portable = (value) => value.split(path.sep).join('/');
async function files(directory, root = directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symbolic link: ${path.join(directory, entry.name)}`);
    const filename = path.join(directory, entry.name);
    result.push(...(entry.isDirectory() ? await files(filename, root) : [portable(path.relative(root, filename))]));
  }
  return result;
}
async function verifyLegacy() {
  let checked = 0;
  for (const [name, hash] of Object.entries(baseline)) {
    if (name === 'index.html') continue;
    const filename = path.resolve(distribution, name);
    if (!filename.startsWith(`${distribution}${path.sep}`) || /^v5(?:\/|\\)/i.test(name)) throw new Error(`Invalid legacy baseline path: ${name}`);
    if (await digest(filename) !== hash) throw new Error(`An earlier collection file changed: ${name}`);
    checked++;
  }
  return checked;
}
if (!baseline['index.html'] || !baseline['v4/index.html']) throw new Error('The V5 baseline must include the current chooser and V4.');
const unrecordedLegacy = (await files(distribution)).filter((name) => name !== 'index.html' && !name.startsWith('v5/') && !Object.hasOwn(baseline, name));
if (unrecordedLegacy.length) throw new Error(`Existing collection files are missing from the baseline: ${unrecordedLegacy.join(', ')}`);
const checked = await verifyLegacy();
if (!(await stat(path.join(sourceRoot, 'index.html'))).isFile()) throw new Error('Build V5 before assembly.');
const chooserPath = path.join(distribution, 'index.html');
let chooser = await readFile(chooserPath, 'utf8');
const previous = '<a href="/v4/">V4 — Your Daily Ritual</a>';
const entry = '<a href="/v5/">V5 — Chocolate, Every Day</a>';
const existingEntries = [...chooser.matchAll(/href=["']\/v5\/["']/g)].length;
if (existingEntries > 1) throw new Error('The collection has duplicate V5 chooser entries.');
if (!chooser.includes(previous)) throw new Error('The existing V4 chooser entry was not found.');
if (existingEntries === 1 && !chooser.includes(entry)) throw new Error('An unexpected V5 chooser entry already exists.');
if (existingEntries === 0) {
  chooser = chooser.replace(previous, `${previous}\n        ${entry}`);
  chooser = chooser.replace('Slipstream, Your Daily Ritual, and the three opening studies.', 'Slipstream, Your Daily Ritual, Chocolate, Every Day, and the three opening studies.');
}
await cp(sourceRoot, targetRoot, { recursive: true });
if (existingEntries === 0) await writeFile(chooserPath, chooser);
const sourceFiles = await files(sourceRoot);
const assembledFiles = await files(targetRoot);
const extraFiles = assembledFiles.filter((name) => !sourceFiles.includes(name));
if (extraFiles.length) throw new Error(`Unexpected assembled V5 output; inspect before publication: ${extraFiles.join(', ')}`);
for (const name of sourceFiles) {
  if (await digest(path.join(sourceRoot, name)) !== await digest(path.join(targetRoot, name))) throw new Error(`V5 assembly mismatch: ${name}`);
}
await verifyLegacy();
console.log(`Assembled /v5/: ${sourceFiles.length} files and exactly one chooser entry.`);
console.log(`Preserved all ${checked} earlier collection files byte for byte; only the chooser and /v5/ changed.`);
