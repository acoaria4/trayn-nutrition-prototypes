import { createHash } from 'node:crypto';
import { cp, readFile, readdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const checkout = path.join(repo, 'sites/trayn-nutrition-v2/.sites-checkout');
const distribution = path.join(checkout, 'dist');
const baselinePath = path.join(repo, 'output/sites-v4/baseline.json');
const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
const manifest = JSON.parse(await readFile(path.join(checkout, '.openai/hosting.json'), 'utf8'));
if (manifest.project_id !== 'appgprj_6ad019fa261081918a78a062818d6585' || manifest.static?.directory !== 'dist') {
  throw new Error('The checkout is not the selected static prototype collection.');
}
const digest = async filename => createHash('sha256').update(await readFile(filename)).digest('hex');
async function verifyLegacy() {
  let checked = 0;
  for (const [name, hash] of Object.entries(baseline)) {
    if (name === 'index.html') continue;
    if (await digest(path.join(distribution, name)) !== hash) throw new Error(`An earlier collection file changed: ${name}`);
    checked++;
  }
  return checked;
}
const checked = await verifyLegacy();
const v4Source = path.join(repo, 'v4-ritual/dist');
if (!(await stat(path.join(v4Source, 'index.html'))).isFile()) throw new Error('Build V4 before assembly.');
await cp(v4Source, path.join(distribution, 'v4'), { recursive: true });
const chooserPath = path.join(distribution, 'index.html');
let chooser = await readFile(chooserPath, 'utf8');
if (!chooser.includes('href="/v4/"')) {
  const previous = '<a href="/v3/">V3 — Slipstream</a>';
  if (!chooser.includes(previous)) throw new Error('The existing V3 chooser entry was not found.');
  chooser = chooser.replace(previous, `${previous}\n        <a href="/v4/">V4 — Your Daily Ritual</a>`);
  chooser = chooser.replace('Explore After Dark, Under Tension, Slipstream, and the three opening studies.', 'Explore After Dark, Under Tension, Slipstream, Your Daily Ritual, and the three opening studies.');
  await writeFile(chooserPath, chooser);
}
async function files(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await files(absolute)); else result.push(absolute);
  }
  return result;
}
for (const filename of await files(v4Source)) {
  const name = path.relative(v4Source, filename);
  if (await digest(filename) !== await digest(path.join(distribution, 'v4', name))) throw new Error(`V4 assembly mismatch: ${name}`);
}
await verifyLegacy();
console.log(`Assembled /v4/ and its chooser entry. Preserved all ${checked} earlier version/draft/compatibility files byte for byte.`);
