import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const checkout = path.join(repositoryRoot, 'sites/trayn-nutrition-v2/.sites-checkout');
const distribution = path.join(checkout, 'dist');
const sourceRoot = path.join(repositoryRoot, 'v5/dist');
const targetRoot = path.join(distribution, 'v5');
const recordRoot = path.join(repositoryRoot, 'output/sites-v5-continuous');
const baselinePath = path.join(recordRoot, 'baseline.json');
const projectId = 'appgprj_6ad019fa261081918a78a062818d6585';
const portable = value => value.split(path.sep).join('/');
const digest = async filename => createHash('sha256').update(await readFile(filename)).digest('hex');
const isCurrentV5 = name => name.startsWith('v5/') && !name.startsWith('v5/proof/');

async function files(directory, base = directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected collection symlink: ${filename}`);
    result.push(...(entry.isDirectory() ? await files(filename, base) : [portable(path.relative(base, filename))]));
  }
  return result;
}

const manifest = JSON.parse(await readFile(path.join(checkout, '.openai/hosting.json'), 'utf8'));
if (manifest.project_id !== projectId || manifest.static?.directory !== 'dist') {
  throw new Error('The checkout is not the selected static prototype collection.');
}

if (process.argv.includes('--baseline')) {
  const existing = await files(distribution);
  if (!existing.includes('v5/index.html') || !existing.includes('v5/proof/index.html') || !existing.includes('v4/index.html')) {
    throw new Error('The pre-integration collection must include V4, current V5 and the isolated proof.');
  }
  const baseline = Object.fromEntries(await Promise.all(existing.map(async name => [name, await digest(path.join(distribution, name))])));
  await mkdir(recordRoot, { recursive: true });
  await writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, { flag: 'wx' });
  console.log(`Recorded ${existing.length} collection files before continuous V5 integration.`);
} else {
  const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
  const protectedEntries = Object.entries(baseline).filter(([name]) => !isCurrentV5(name));
  if (!baseline['v5/proof/index.html'] || !baseline['v5/index.html']) throw new Error('The integration baseline is incomplete.');
  async function verifyProtected() {
    for (const [name, expected] of protectedEntries) {
      const absolute = path.resolve(distribution, name);
      if (!absolute.startsWith(`${distribution}${path.sep}`)) throw new Error(`Invalid baseline path: ${name}`);
      if (await digest(absolute) !== expected) throw new Error(`A protected collection file changed: ${name}`);
    }
  }
  await verifyProtected();
  const sourceFiles = await files(sourceRoot);
  if (!sourceFiles.includes('index.html') || sourceFiles.some(name => name.startsWith('proof/'))) {
    throw new Error('Build the current V5 separately; its output must not contain the isolated proof.');
  }
  const expected = new Set(sourceFiles);
  const missingLegacy = Object.keys(baseline)
    .filter(isCurrentV5)
    .map(name => name.slice('v5/'.length))
    .filter(name => !expected.has(name));
  if (missingLegacy.length) throw new Error(`Existing V5 files are absent from the new build; preserve or explicitly review them: ${missingLegacy.join(', ')}`);
  const unrecorded = (await files(distribution)).filter(name => !Object.hasOwn(baseline, name) && !isCurrentV5(name));
  if (unrecorded.length) throw new Error(`Unexpected additions outside current V5: ${unrecorded.join(', ')}`);

  await cp(sourceRoot, targetRoot, { recursive: true });
  const assembledFiles = (await files(targetRoot)).filter(name => !name.startsWith('proof/'));
  if (assembledFiles.length !== sourceFiles.length || assembledFiles.some(name => !expected.has(name))) {
    throw new Error('Unexpected current V5 assembly output; the isolated proof must remain separate.');
  }
  for (const name of sourceFiles) {
    if (await digest(path.join(sourceRoot, name)) !== await digest(path.join(targetRoot, name))) {
      throw new Error(`Continuous V5 assembly mismatch: ${name}`);
    }
  }
  await verifyProtected();
  console.log(`Assembled continuous /v5/: ${sourceFiles.length} files.`);
  console.log(`Preserved all ${protectedEntries.length} protected collection files byte for byte, including the complete /v5/proof/ route.`);
}
